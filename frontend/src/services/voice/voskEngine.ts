import type { VoiceCommandMatch } from './types';
import { parseVoiceCommand } from './voiceService';

const LOCAL_VOSK_SCRIPT = '/voice/vosk.js';
const LOCAL_MODEL_URL = '/voice/vosk-model-small-pt-0.3.tar.gz';
const CDN_VOSK_SCRIPT = 'https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js';
const CDN_MODEL_URL = 'https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-pt-0.3.tar.gz';

// Gramática enxuta focada nos comandos de voz do Modo Cozinha para baixa latência e alta precisão em pt-BR
const COOKING_GRAMMAR_PHRASES: string[] = [
  'anterior', 'passo anterior', 'etapa anterior',
  'voltar', 'volta', 'volte', 'voltar passo', 'retornar', 'recuar', 'atrás', 'trás',
  'próximo passo', 'avançar passo', 'passo seguinte', 'próxima etapa',
  'avançar', 'avança', 'avance', 'próximo', 'próxima', 'seguir', 'adiante', 'continua', 'continuar', 'frente', 'passo',
  'repetir instrução', 'repetir passo', 'ler instrução', 'repetir', 'repete', 'repita', 'ler de novo', 'falar de novo', 'instrução', 'leia',
  'iniciar timer', 'começar timer', 'iniciar cronômetro', 'começar cronômetro', 'iniciar tempo', 'iniciar', 'começar', 'ligar',
  'pausar timer', 'parar timer', 'pausar cronômetro', 'parar cronômetro', 'pausar tempo', 'pausar', 'parar', 'pausa', 'desligar',
  'timer', 'cronômetro', 'tempo',
  'quais os ingredientes', 'ler ingredientes', 'ingredientes', 'ingrediente', 'lista',
  'ei chef', 'oi chef', 'chef nano', 'ei nano', 'chef', 'nano',
  'pergunta para ia', 'trocar ingrediente', 'substituir ingrediente', 'como substituo', 'trocar', 'substituir',
  'finalizar receita', 'concluir receita', 'finalizar', 'concluir', 'terminei', 'acabei', 'pronto',
  'ajuda', 'comandos', 'o que posso falar', 'quais os comandos',
  '[unk]',
];

const GRAMMAR_JSON = JSON.stringify(COOKING_GRAMMAR_PHRASES);

interface VoskRecognizerEventMap {
  partialresult: { result?: { partial?: string } };
  result: { result?: { text?: string } };
}

interface VoskModelEventMap {
  load: { result?: boolean };
  error: unknown;
}

interface VoskRecognizerInstance {
  on: <K extends keyof VoskRecognizerEventMap>(
    event: K,
    cb: (msg: VoskRecognizerEventMap[K]) => void
  ) => void;
  remove: () => void;
  acceptWaveformFloat: (data: Float32Array, sampleRate: number) => void;
}

interface VoskModelInstance {
  on: <K extends keyof VoskModelEventMap>(
    event: K,
    cb: (msg: VoskModelEventMap[K]) => void
  ) => void;
  terminate: () => void;
  worker?: Worker;
  KaldiRecognizer: new (sampleRate: number, grammarJson?: string) => VoskRecognizerInstance;
}

interface VoskGlobal {
  Model: new (modelUrl: string, logLevel?: number) => VoskModelInstance;
}

declare global {
  interface Window {
    Vosk?: VoskGlobal;
    webkitAudioContext?: typeof AudioContext;
    __temperaVoskBlobPatched?: boolean;
  }
}

export interface VoskSessionCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onResult: (match: VoiceCommandMatch) => void;
  onListeningChange: (listening: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
  onError: (errCode: string, customMessage?: string) => void;
}

let scriptPromise: Promise<void> | null = null;
let modelLoadingPromise: Promise<VoskModelInstance> | null = null;
let cachedModel: VoskModelInstance | null = null;
let cachedRecognizer: VoskRecognizerInstance | null = null;

let activeCallbacks: VoskSessionCallbacks | null = null;
let isSessionActive = false;
let commandTriggeredInUtterance = false;
let lastPartialText = '';
const lastCommandTimeByType = new Map<string, number>();
let utteranceResetTimer: ReturnType<typeof setTimeout> | null = null;

let audioContext: AudioContext | null = null;
let micStream: MediaStream | null = null;
let sourceNode: MediaStreamAudioSourceNode | null = null;
let processorNode: ScriptProcessorNode | null = null;
let gainNode: GainNode | null = null;
let runningGain = 2.5;

/**
 * Evita que o Worker do vosk-browser trave tentando montar IDBFS em contextos restritos/anônimos.
 */
function ensureBlobWorkerPatch(): void {
  if (typeof window === 'undefined' || window.__temperaVoskBlobPatched || typeof window.Blob !== 'function') {
    return;
  }
  window.__temperaVoskBlobPatched = true;
  const OrigBlob = window.Blob;

  const PatchedBlob = function (parts?: BlobPart[], options?: BlobPropertyBag): Blob {
    if (
      Array.isArray(parts) &&
      parts.length === 1 &&
      typeof parts[0] === 'string' &&
      parts[0].includes('Vosk.FS.mount')
    ) {
      const patched = parts[0]
        .replace(
          'this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath);',
          '/* MEMFS only - compatibilidade maxima em navegadores web */'
        )
        .replace(/return this\.Vosk\.syncFilesystem\((true|false)\);/g, 'return Promise.resolve(true);');
      return new OrigBlob([patched], options);
    }
    return new OrigBlob(parts, options);
  } as unknown as typeof Blob;

  PatchedBlob.prototype = OrigBlob.prototype;
  window.Blob = PatchedBlob;
}

function downsampleTo16k(inputBuffer: Float32Array, inputSampleRate: number): Float32Array {
  if (!inputSampleRate || inputSampleRate === 16000) {
    return inputBuffer;
  }
  const ratio = inputSampleRate / 16000;
  const newLength = Math.round(inputBuffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < inputBuffer.length; i++) {
      accum += inputBuffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function applyAgcToFloatBuffer(samples: Float32Array): Float32Array {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  if (peak > 0.006) {
    const targetGain = Math.min(8.0, Math.max(1.0, 0.6 / peak));
    runningGain = runningGain * 0.75 + targetGain * 0.25;
  }
  if (Math.abs(runningGain - 1.0) < 0.05) {
    return samples;
  }
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let v = samples[i] * runningGain;
    if (v > 1.0) v = 1.0;
    else if (v < -1.0) v = -1.0;
    out[i] = v;
  }
  return out;
}

function cleanTranscript(raw: string): string {
  return raw.replace(/\[unk\]/g, '').replace(/\s+/g, ' ').trim();
}

function maybeEmitCommand(rawText: string, confidence: number): boolean {
  const match = parseVoiceCommand(rawText, confidence);
  if (match.type === 'UNKNOWN') return false;

  const now = Date.now();
  const prevTime = lastCommandTimeByType.get(match.type) ?? 0;
  const cooldownMs = match.type === 'HELP' ? 400 : 850;
  if (now - prevTime < cooldownMs) {
    return false;
  }
  lastCommandTimeByType.set(match.type, now);
  activeCallbacks?.onResult(match);
  return true;
}

/**
 * Recria instantaneamente o KaldiRecognizer em memória (< 1ms) após cada comando
 * reconhecido, limpando o buffer acústico para evitar repetições e acúmulo de palavras.
 */
function resetActiveRecognizer(): void {
  if (utteranceResetTimer) {
    clearTimeout(utteranceResetTimer);
    utteranceResetTimer = null;
  }
  commandTriggeredInUtterance = false;
  lastPartialText = '';

  if (!cachedModel) return;
  const previous = cachedRecognizer;
  cachedRecognizer = null;
  if (previous) {
    try {
      previous.remove();
    } catch { /* noop */ }
  }
  const fresh = new cachedModel.KaldiRecognizer(16000, GRAMMAR_JSON);
  cachedRecognizer = fresh;
  attachRecognizerEvents(fresh);
}

function loadScriptUrl(url: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Vosk && typeof window.Vosk.Model === 'function') {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Tempo limite ao carregar o motor de voz.'));
      }
    }, timeoutMs);

    script.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (window.Vosk && typeof window.Vosk.Model === 'function') {
        resolve();
      } else {
        reject(new Error('Motor de voz indisponível após carregamento.'));
      }
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Falha ao carregar script de voz: ${url}`));
    };

    document.head.appendChild(script);
  });
}

function ensureVoskScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Ambiente sem DOM.'));
  }
  if (window.Vosk && typeof window.Vosk.Model === 'function') {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  ensureBlobWorkerPatch();
  scriptPromise = loadScriptUrl(LOCAL_VOSK_SCRIPT, 10000)
    .catch(() => loadScriptUrl(CDN_VOSK_SCRIPT, 25000))
    .catch((err) => {
      scriptPromise = null;
      throw err;
    });

  return scriptPromise;
}

function instantiateModelFromUrl(modelUrl: string, timeoutMs: number): Promise<VoskModelInstance> {
  return new Promise((resolve, reject) => {
    const VoskApi = window.Vosk;
    if (!VoskApi) {
      reject(new Error('Vosk não inicializado.'));
      return;
    }

    try {
      const model = new VoskApi.Model(modelUrl, -1);
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { model.terminate(); } catch { /* noop */ }
          reject(new Error('Tempo limite ao carregar modelo de voz.'));
        }
      }, timeoutMs);

      model.on('load', (msg) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (msg?.result) {
          resolve(model);
        } else {
          try { model.terminate(); } catch { /* noop */ }
          reject(new Error('Falha ao inicializar modelo de voz.'));
        }
      });

      model.on('error', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { model.terminate(); } catch { /* noop */ }
        reject(new Error('Erro no modelo de reconhecimento de voz.'));
      });

      model.worker?.addEventListener('error', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { model.terminate(); } catch { /* noop */ }
        reject(new Error('Erro no worker de reconhecimento de voz.'));
      });
    } catch (err) {
      reject(err);
    }
  });
}

function attachRecognizerEvents(recognizer: VoskRecognizerInstance): void {
  recognizer.on('partialresult', (msg) => {
    if (!isSessionActive || recognizer !== cachedRecognizer) return;
    const clean = cleanTranscript(msg?.result?.partial || '');
    if (!clean) {
      lastPartialText = '';
      return;
    }
    if (clean === lastPartialText) return;
    lastPartialText = clean;

    if (utteranceResetTimer) clearTimeout(utteranceResetTimer);
    utteranceResetTimer = setTimeout(() => {
      if (recognizer !== cachedRecognizer) return;
      const pendingFinal = lastPartialText;
      const alreadyTriggered = commandTriggeredInUtterance;
      commandTriggeredInUtterance = false;
      lastPartialText = '';
      if (pendingFinal && isSessionActive) {
        activeCallbacks?.onTranscript(pendingFinal, true);
        if (!alreadyTriggered && maybeEmitCommand(pendingFinal, 0.92)) {
          resetActiveRecognizer();
        }
      }
    }, 650);

    activeCallbacks?.onTranscript(clean, false);

    if (!commandTriggeredInUtterance) {
      const normalized = clean.toLowerCase();
      // Aguarda um frame caso tenha dito apenas "passo" para diferenciar de "passo anterior"
      if (normalized !== 'passo' && maybeEmitCommand(clean, 0.9)) {
        commandTriggeredInUtterance = true;
        activeCallbacks?.onTranscript(clean, true);
        resetActiveRecognizer();
      }
    }
  });

  recognizer.on('result', (msg) => {
    if (recognizer !== cachedRecognizer) return;
    if (utteranceResetTimer) {
      clearTimeout(utteranceResetTimer);
      utteranceResetTimer = null;
    }
    const wasTriggered = commandTriggeredInUtterance;
    commandTriggeredInUtterance = false;
    lastPartialText = '';

    if (!isSessionActive) return;
    const clean = cleanTranscript(msg?.result?.text || '');
    if (!clean) return;

    activeCallbacks?.onTranscript(clean, true);
    if (!wasTriggered && maybeEmitCommand(clean, 0.95)) {
      resetActiveRecognizer();
    }
  });
}

function ensureVoskRecognizer(): Promise<VoskRecognizerInstance> {
  if (cachedRecognizer) {
    return Promise.resolve(cachedRecognizer);
  }
  if (modelLoadingPromise) {
    return modelLoadingPromise.then(() => {
      if (!cachedRecognizer && cachedModel) {
        cachedRecognizer = new cachedModel.KaldiRecognizer(16000, GRAMMAR_JSON);
        attachRecognizerEvents(cachedRecognizer);
      }
      if (!cachedRecognizer) {
        throw new Error('Reconhecedor de voz não inicializado.');
      }
      return cachedRecognizer;
    });
  }

  modelLoadingPromise = ensureVoskScript()
    .then(() =>
      instantiateModelFromUrl(LOCAL_MODEL_URL, 20000).catch(() =>
        instantiateModelFromUrl(CDN_MODEL_URL, 60000)
      )
    )
    .then((model) => {
      cachedModel = model;
      cachedRecognizer = new model.KaldiRecognizer(16000, GRAMMAR_JSON);
      attachRecognizerEvents(cachedRecognizer);
      return model;
    })
    .catch((err) => {
      modelLoadingPromise = null;
      throw err;
    });

  return modelLoadingPromise.then(() => {
    if (!cachedRecognizer) {
      throw new Error('Reconhecedor de voz indisponível.');
    }
    return cachedRecognizer;
  });
}

function stopAudioPipeline(): void {
  if (utteranceResetTimer) {
    clearTimeout(utteranceResetTimer);
    utteranceResetTimer = null;
  }
  if (processorNode) {
    try {
      processorNode.onaudioprocess = null;
      processorNode.disconnect();
    } catch { /* noop */ }
    processorNode = null;
  }
  if (sourceNode) {
    try { sourceNode.disconnect(); } catch { /* noop */ }
    sourceNode = null;
  }
  if (gainNode) {
    try { gainNode.disconnect(); } catch { /* noop */ }
    gainNode = null;
  }
  if (micStream) {
    try {
      micStream.getTracks().forEach((track) => track.stop());
    } catch { /* noop */ }
    micStream = null;
  }
}

export function isVoskAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const hasMedia = Boolean(
    navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
  );
  const hasAudioCtx = Boolean(window.AudioContext || window.webkitAudioContext);
  return hasMedia && hasAudioCtx;
}

export async function startVoskListening(callbacks: VoskSessionCallbacks): Promise<void> {
  activeCallbacks = callbacks;
  isSessionActive = true;
  commandTriggeredInUtterance = false;
  lastPartialText = '';

  if (!isVoskAudioSupported()) {
    isSessionActive = false;
    callbacks.onListeningChange(false);
    callbacks.onError('audio-capture', 'Microfone não disponível neste navegador.');
    return;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (AudioCtx && (!audioContext || audioContext.state === 'closed')) {
    try {
      audioContext = new AudioCtx();
    } catch { /* fallback handled later */ }
  }
  if (audioContext && audioContext.state === 'suspended') {
    try {
      await audioContext.resume();
    } catch { /* ignore */ }
  }

  if (!cachedRecognizer) {
    callbacks.onLoadingChange(true);
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      })
      .catch(() => navigator.mediaDevices.getUserMedia({ audio: true, video: false }));
  } catch (err: unknown) {
    callbacks.onLoadingChange(false);
    isSessionActive = false;
    callbacks.onListeningChange(false);
    const errName = (err as { name?: string })?.name;
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      callbacks.onError('not-allowed');
    } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      callbacks.onError('audio-capture');
    } else {
      callbacks.onError(
        'audio-capture',
        'Não foi possível acessar o microfone. Verifique a permissão no navegador.'
      );
    }
    return;
  }

  if (!isSessionActive) {
    stream.getTracks().forEach((track) => track.stop());
    callbacks.onLoadingChange(false);
    return;
  }

  let recognizer: VoskRecognizerInstance;
  try {
    recognizer = await ensureVoskRecognizer();
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    callbacks.onLoadingChange(false);
    isSessionActive = false;
    callbacks.onListeningChange(false);
    callbacks.onError(
      'network',
      'Não foi possível inicializar o reconhecimento de voz agora. Tente novamente.'
    );
    return;
  }

  if (!isSessionActive) {
    stream.getTracks().forEach((track) => track.stop());
    callbacks.onLoadingChange(false);
    return;
  }

  stopAudioPipeline();
  micStream = stream;

  if (!audioContext || audioContext.state === 'closed') {
    audioContext = new AudioCtx!();
  }
  if (audioContext.state === 'suspended') {
    try {
      await audioContext.resume();
    } catch { /* ignore */ }
  }

  const source = audioContext.createMediaStreamSource(stream);
  const processor = audioContext.createScriptProcessor(2048, 1, 1);
  const silentGain = audioContext.createGain();
  silentGain.gain.value = 0.0001;

  sourceNode = source;
  processorNode = processor;
  gainNode = silentGain;

  processor.onaudioprocess = (event: AudioProcessingEvent) => {
    if (!isSessionActive || !cachedRecognizer) return;
    try {
      const input = event.inputBuffer.getChannelData(0);
      const samples16k = downsampleTo16k(
        input,
        event.inputBuffer.sampleRate || audioContext?.sampleRate || 16000
      );
      const boosted = applyAgcToFloatBuffer(samples16k);
      cachedRecognizer.acceptWaveformFloat(boosted, 16000);
    } catch {
      // Ignora erro pontual de buffer
    }
  };

  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(audioContext.destination);

  callbacks.onLoadingChange(false);
  callbacks.onListeningChange(true);
}

export function stopVoskListening(): void {
  isSessionActive = false;
  commandTriggeredInUtterance = false;
  lastPartialText = '';
  stopAudioPipeline();
  activeCallbacks?.onLoadingChange(false);
  activeCallbacks?.onListeningChange(false);
}
