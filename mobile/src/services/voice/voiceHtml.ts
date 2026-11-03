/**
 * HTML + JavaScript autônomo contendo a engine de Reconhecimento de Voz 100% On-Device (Client-Side).
 * Combina:
 * 1. Motor neural offline em WebAssembly (Vosk WASM + Kaldi FST em Português) via Web Audio API (getUserMedia),
 *    que funciona diretamente dentro do WKWebView (iOS) / WebView (Android) no Expo Go sem enviar áudio para servidor.
 * 2. Web Speech API nativa para navegadores Desktop/Web compatíveis.
 */
export const getVoiceHtml = (): string => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Tempera Client Voice Engine</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
  </style>

  <!-- Polyfills para WebView iOS/Android e Patch de Resiliência do Worker Vosk WASM -->
  <script>
    (function() {
      if (typeof window !== 'undefined') {
        // 1. Polyfill de crypto.getRandomValues caso ausente
        if (!window.crypto) window.crypto = {};
        if (!window.crypto.getRandomValues) {
          window.crypto.getRandomValues = function(arr) {
            for (var i = 0; i < arr.length; i++) {
              arr[i] = Math.floor(Math.random() * 256);
            }
            return arr;
          };
        }

        // 2. Polyfill para navigator.mediaDevices.getUserMedia em WebViews
        if (!window.navigator) window.navigator = {};
        if (!window.navigator.mediaDevices) {
          window.navigator.mediaDevices = {};
        }
        if (!window.navigator.mediaDevices.getUserMedia) {
          var legacy = window.navigator.getUserMedia ||
                       window.navigator.webkitGetUserMedia ||
                       window.navigator.mozGetUserMedia ||
                       window.navigator.msGetUserMedia;
          if (legacy) {
            window.navigator.mediaDevices.getUserMedia = function(constraints) {
              return new Promise(function(resolve, reject) {
                legacy.call(window.navigator, constraints, resolve, reject);
              });
            };
          }
        }

        // 3. Patch do Blob Worker do Vosk para suportar WebViews com IndexedDB restrito (MEMFS fallback) e URLs blob:null
        var OrigBlob = window.Blob;
        if (OrigBlob) {
          window.Blob = function(parts, options) {
            if (
              options &&
              options.type === 'application/javascript' &&
              parts &&
              parts.length === 1 &&
              typeof parts[0] === 'string' &&
              parts[0].indexOf('RecognizerWorker') !== -1
            ) {
              var patched = parts[0]
                .replace(
                  'this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath);',
                  'try { this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath); } catch(e) {}'
                )
                .replace(
                  /return this\\.Vosk\\.syncFilesystem\\((true|false)\\);/g,
                  'return this.Vosk.syncFilesystem($1).catch(function() { return true; });'
                )
                .replace(
                  'location.href.replace(/^blob:/, "")',
                  '(location.href.indexOf("blob:http") === 0 ? location.href.replace(/^blob:/, "") : "https://localhost/")'
                );
              return new OrigBlob([patched], options);
            }
            return new OrigBlob(parts, options);
          };
          window.Blob.prototype = OrigBlob.prototype;
        }
      }
    })();
  </script>

  <!-- Engine Vosk WASM (Kaldi On-Device Speech Recognition) -->
  <script src="https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js" crossorigin="anonymous"></script>
</head>
<body>
  <script>
    (function() {
      var VOSK_MODEL_URL = 'https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-pt-0.3.tar.gz';

      // Gramática restrita de comandos culinários em Português (todas as palavras validadas no dicionário pt-0.3)
      var GRAMMAR_PHRASES = [
        'próximo passo', 'avançar passo', 'passo seguinte', 'próxima etapa',
        'próximo', 'próxima', 'avançar', 'avança', 'seguir', 'adiante', 'continua', 'continuar', 'frente', 'passo',
        'passo anterior', 'voltar passo', 'voltar', 'volta', 'anterior', 'retornar', 'recuar', 'atrás', 'trás',
        'repetir instrução', 'repetir passo', 'ler instrução', 'repetir', 'repete', 'repita', 'ler de novo', 'falar de novo', 'instrução', 'leia',
        'iniciar cronômetro', 'começar cronômetro', 'iniciar tempo', 'começar tempo', 'ligar cronômetro', 'iniciar', 'começar', 'ligar',
        'pausar cronômetro', 'parar cronômetro', 'pausar tempo', 'parar tempo', 'pausar', 'parar', 'pausa', 'desligar',
        'cronômetro', 'tempo', 'relógio', 'time',
        'quais os ingredientes', 'ler ingredientes', 'ingredientes', 'ingrediente', 'itens', 'lista',
        'finalizar receita', 'concluir receita', 'finalizar', 'concluir', 'terminei', 'acabei', 'pronto', 'receita',
        'ajuda', 'comandos', 'socorro', 'menu',
        '[unk]'
      ];

      function sendToApp(payload) {
        var str = JSON.stringify(payload);
        try {
          if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
            window.ReactNativeWebView.postMessage(str);
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage(str, '*');
          }
        } catch(e) {}
      }

      function normalizeText(text) {
        if (!text) return '';
        return text
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\\u0300-\\u036f]/g, '')
          .replace(/\\[unk\\]/g, '')
          .replace(/[.,/#!$%^&*;:{}=\\-_~()]/g, '')
          .replace(/\\s+/g, ' ')
          .trim();
      }

      function parseVoiceCommand(rawText, isFinal) {
        var norm = normalizeText(rawText);
        if (!norm) return 'UNKNOWN';

        // 1. Passo Anterior (avaliado antes de Próximo Passo)
        if (/\\b(anterior|voltar|volta|retornar|passo anterior|voltar passo|recuar|atras|tras)\\b/i.test(norm)) {
          return 'PREV_STEP';
        }

        // 2. Repetir Instrução (avaliado antes de Próximo Passo)
        if (/\\b(repetir|repete|repita|ler de novo|falar de novo|o que e pra fazer|ler instrucao|repetir instrucao|repetir passo|instrucao|leia|novamente)\\b/i.test(norm)) {
          return 'REPEAT_STEP';
        }

        // 3. Timer: Iniciar / Pausar / Alternar
        if (/\\b(iniciar timer|comecar timer|play timer|iniciar cronometro|comecar cronometro|iniciar tempo|comecar tempo|ligar cronometro|iniciar time|comecar time|iniciar|comecar|ligar)\\b/i.test(norm)) {
          return 'START_TIMER';
        }
        if (/\\b(pausar timer|parar timer|stop timer|pausar cronometro|parar cronometro|pausar tempo|parar tempo|pausar time|parar time|pausar|parar|pausa|desligar)\\b/i.test(norm)) {
          return 'PAUSE_TIMER';
        }
        if (/\\b(timer|cronometro|cronometro agora|tempo|relogio|time)\\b/i.test(norm)) {
          return 'TOGGLE_TIMER';
        }

        // 4. Ingredientes
        if (/\\b(ingredientes|quais ingredientes|quais os ingredientes|ler ingredientes|ingrediente|o que preciso|itens|lista)\\b/i.test(norm)) {
          return 'READ_INGREDIENTS';
        }

        // 5. Concluir / Finalizar
        if (/\\b(finalizar|concluir|terminei|acabei|pronto|finalizar receita|concluir receita|receita)\\b/i.test(norm)) {
          return 'FINISH_RECIPE';
        }

        // 6. Ajuda / Comandos
        if (/\\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\\b/i.test(norm)) {
          return 'HELP';
        }

        // 7. Próximo Passo
        // Se for apenas "passo" em resultado parcial, aguarda para garantir que não será "passo anterior"
        if (norm === 'passo' && !isFinal) {
          return 'UNKNOWN';
        }
        if (/\\b(proximo|proxima|avancar|avanca|avancar passo|proximo passo|proxima etapa|seguir|adiante|passo seguinte|continua|continuar|frente|passo)\\b/i.test(norm)) {
          return 'NEXT_STEP';
        }

        return 'UNKNOWN';
      }

      // Downsampler anti-aliasing de 48kHz/44.1kHz para 16kHz (taxa nativa do modelo acústico)
      function downsampleTo16k(inputBuffer, inputSampleRate) {
        if (!inputSampleRate || inputSampleRate === 16000) {
          return new Float32Array(inputBuffer);
        }
        var ratio = inputSampleRate / 16000;
        var newLength = Math.round(inputBuffer.length / ratio);
        var result = new Float32Array(newLength);
        var offsetResult = 0;
        var offsetBuffer = 0;
        while (offsetResult < result.length) {
          var nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
          var accum = 0;
          var count = 0;
          for (var i = offsetBuffer; i < nextOffsetBuffer && i < inputBuffer.length; i++) {
            accum += inputBuffer[i];
            count++;
          }
          result[offsetResult] = count > 0 ? accum / count : 0;
          offsetResult++;
          offsetBuffer = nextOffsetBuffer;
        }
        return result;
      }

      var isMobileWebView = Boolean(window.ReactNativeWebView);
      var shouldKeepListening = false;
      var isListening = false;
      var isSpeakingTts = false;

      // Estado do motor Vosk WASM
      var voskModel = null;
      var voskRecognizer = null;
      var voskLoadingPromise = null;
      var commandTriggeredInUtterance = false;
      var lastPartialText = '';
      var utteranceResetTimer = null;
      var lastCommandTime = 0;

      // Nós de áudio persistidos globalmente para evitar coleta pelo Garbage Collector do WebKit
      window.__temperaAudioNodes = {
        audioContext: null,
        micStream: null,
        sourceNode: null,
        processorNode: null,
        gainNode: null
      };

      function emitCommandIfValid(cmd, transcriptText) {
        var now = Date.now();
        if (now - lastCommandTime < 1800 && cmd !== 'HELP') {
          return false;
        }
        lastCommandTime = now;
        sendToApp({
          type: 'VOICE_COMMAND',
          command: cmd,
          transcript: transcriptText,
          confidence: 0.95
        });
        return true;
      }

      function preloadVoskEngine() {
        if (voskRecognizer) {
          return Promise.resolve(voskRecognizer);
        }
        if (voskLoadingPromise) {
          return voskLoadingPromise;
        }
        if (typeof Vosk === 'undefined' || typeof Vosk.createModel !== 'function') {
          return Promise.reject(new Error('Biblioteca de voz offline ainda não carregada.'));
        }

        voskLoadingPromise = Vosk.createModel(VOSK_MODEL_URL, -1)
          .then(function(model) {
            voskModel = model;
            var recognizer = new model.KaldiRecognizer(16000, JSON.stringify(GRAMMAR_PHRASES));

            recognizer.on('partialresult', function(msg) {
              if (!shouldKeepListening || isSpeakingTts) return;
              var raw = (msg && msg.result && msg.result.partial) || '';
              var clean = raw.replace(/\\[unk\\]/g, '').replace(/\\s+/g, ' ').trim();
              if (!clean) {
                lastPartialText = '';
                return;
              }
              if (clean === lastPartialText) {
                return;
              }
              lastPartialText = clean;

              if (utteranceResetTimer) clearTimeout(utteranceResetTimer);
              utteranceResetTimer = setTimeout(function() {
                commandTriggeredInUtterance = false;
                lastPartialText = '';
              }, 1800);

              sendToApp({
                type: 'VOICE_TRANSCRIPT',
                text: clean,
                isFinal: false
              });

              if (!commandTriggeredInUtterance) {
                var cmd = parseVoiceCommand(clean, false);
                if (cmd !== 'UNKNOWN') {
                  commandTriggeredInUtterance = true;
                  emitCommandIfValid(cmd, clean);
                }
              }
            });

            recognizer.on('result', function(msg) {
              if (utteranceResetTimer) {
                clearTimeout(utteranceResetTimer);
                utteranceResetTimer = null;
              }
              var wasTriggered = commandTriggeredInUtterance;
              commandTriggeredInUtterance = false;
              lastPartialText = '';

              if (!shouldKeepListening || isSpeakingTts) return;
              var raw = (msg && msg.result && msg.result.text) || '';
              var clean = raw.replace(/\\[unk\\]/g, '').replace(/\\s+/g, ' ').trim();
              if (!clean) return;

              sendToApp({
                type: 'VOICE_TRANSCRIPT',
                text: clean,
                isFinal: true
              });

              if (!wasTriggered) {
                var cmd = parseVoiceCommand(clean, true);
                if (cmd !== 'UNKNOWN') {
                  emitCommandIfValid(cmd, clean);
                }
              }
            });

            voskRecognizer = recognizer;
            return recognizer;
          })
          .catch(function(err) {
            voskLoadingPromise = null;
            throw err;
          });

        return voskLoadingPromise;
      }

      function stopAudioPipeline() {
        var nodes = window.__temperaAudioNodes;
        if (nodes.processorNode) {
          try {
            nodes.processorNode.onaudioprocess = null;
            nodes.processorNode.disconnect();
          } catch(e) {}
          nodes.processorNode = null;
        }
        if (nodes.sourceNode) {
          try { nodes.sourceNode.disconnect(); } catch(e) {}
          nodes.sourceNode = null;
        }
        if (nodes.gainNode) {
          try { nodes.gainNode.disconnect(); } catch(e) {}
          nodes.gainNode = null;
        }
        if (nodes.micStream) {
          try {
            var tracks = nodes.micStream.getTracks ? nodes.micStream.getTracks() : [];
            for (var i = 0; i < tracks.length; i++) {
              tracks[i].stop();
            }
          } catch(e) {}
          nodes.micStream = null;
        }
      }

      function startVoskListening() {
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
          sendToApp({
            type: 'VOICE_ERROR',
            error: 'Microfone indisponível neste contexto.'
          });
          sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
          return;
        }

        if (!voskRecognizer) {
          sendToApp({ type: 'VOICE_PROCESSING', isProcessing: true });
        }
        sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: true });

        var audioConstraints = {
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          },
          video: false
        };

        navigator.mediaDevices.getUserMedia(audioConstraints)
          .catch(function() {
            return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          })
          .then(function(stream) {
            if (!shouldKeepListening) {
              try {
                stream.getTracks().forEach(function(t) { t.stop(); });
              } catch(e) {}
              return;
            }

            stopAudioPipeline();
            var nodes = window.__temperaAudioNodes;
            nodes.micStream = stream;

            return preloadVoskEngine().then(function(recognizer) {
              sendToApp({ type: 'VOICE_PROCESSING', isProcessing: false });
              if (!shouldKeepListening) {
                stopAudioPipeline();
                return;
              }

              var AudioCtx = window.AudioContext || window.webkitAudioContext;
              if (!nodes.audioContext || nodes.audioContext.state === 'closed') {
                nodes.audioContext = new AudioCtx();
              }
              var audioCtx = nodes.audioContext;
              if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
                try { audioCtx.resume(); } catch(e) {}
              }

              var source = audioCtx.createMediaStreamSource(stream);
              var processor = audioCtx.createScriptProcessor(4096, 1, 1);
              var zeroGain = audioCtx.createGain();
              zeroGain.gain.value = 0;

              nodes.sourceNode = source;
              nodes.processorNode = processor;
              nodes.gainNode = zeroGain;

              processor.onaudioprocess = function(event) {
                if (!shouldKeepListening || isSpeakingTts || !voskRecognizer) return;
                try {
                  var inputData = event.inputBuffer.getChannelData(0);
                  var samples16k = downsampleTo16k(inputData, event.inputBuffer.sampleRate || audioCtx.sampleRate || 16000);
                  voskRecognizer.acceptWaveformFloat(samples16k, 16000);
                } catch(e) {}
              };

              source.connect(processor);
              processor.connect(zeroGain);
              zeroGain.connect(audioCtx.destination);

              isListening = true;
              sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: true });
            });
          })
          .catch(function(err) {
            sendToApp({ type: 'VOICE_PROCESSING', isProcessing: false });
            isListening = false;
            shouldKeepListening = false;
            sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
            sendToApp({
              type: 'VOICE_ERROR',
              error: 'Permissão ou acesso ao microfone: ' + (err && err.message ? err.message : 'verifique as permissões.')
            });
          });
      }

      // ==========================================
      // Web Speech API (Apenas para navegadores Desktop/Web fora do WKWebView)
      // ==========================================
      var recognition = null;
      var webSpeechBlocked = isMobileWebView;

      function initWebSpeechIfDesktop() {
        if (webSpeechBlocked) return false;
        var SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognitionClass) {
          webSpeechBlocked = true;
          return false;
        }

        try {
          recognition = new SpeechRecognitionClass();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'pt-BR';
          recognition.maxAlternatives = 1;

          recognition.onstart = function() {
            isListening = true;
            sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: true });
          };

          recognition.onend = function() {
            isListening = false;
            if (shouldKeepListening && !webSpeechBlocked) {
              setTimeout(function() {
                if (shouldKeepListening && !isListening && recognition && !webSpeechBlocked) {
                  try { recognition.start(); } catch(e) {}
                }
              }, 250);
            } else if (!webSpeechBlocked) {
              sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
            }
          };

          recognition.onerror = function(event) {
            if (event.error === 'service-not-allowed' || event.error === 'network' || event.error === 'not-allowed') {
              webSpeechBlocked = true;
              try { recognition.abort(); } catch(e) {}
              recognition = null;
              if (shouldKeepListening) {
                startVoskListening();
              }
              return;
            }
          };

          recognition.onresult = function(event) {
            if (isSpeakingTts) return;
            var finalTranscript = '';
            var interimTranscript = '';

            for (var i = event.resultIndex; i < event.results.length; ++i) {
              var piece = event.results[i][0].transcript;
              if (event.results[i].isFinal) {
                finalTranscript += piece;
              } else {
                interimTranscript += piece;
              }
            }

            var currentTranscript = (finalTranscript || interimTranscript).trim();
            if (currentTranscript) {
              var isFinal = Boolean(finalTranscript);
              sendToApp({
                type: 'VOICE_TRANSCRIPT',
                text: currentTranscript,
                isFinal: isFinal
              });

              var cmd = parseVoiceCommand(currentTranscript, isFinal);
              if (cmd !== 'UNKNOWN') {
                emitCommandIfValid(cmd, currentTranscript);
              }
            }
          };

          return true;
        } catch(err) {
          webSpeechBlocked = true;
          return false;
        }
      }

      // ==========================================
      // API Pública da Janela (Bridge)
      // ==========================================
      window.startListening = function() {
        shouldKeepListening = true;

        if (webSpeechBlocked) {
          startVoskListening();
          return;
        }

        if (!recognition && !initWebSpeechIfDesktop()) {
          startVoskListening();
          return;
        }

        try {
          recognition.start();
        } catch(e) {
          webSpeechBlocked = true;
          startVoskListening();
        }
      };

      window.stopListening = function() {
        shouldKeepListening = false;
        isListening = false;
        commandTriggeredInUtterance = false;
        stopAudioPipeline();
        sendToApp({ type: 'VOICE_PROCESSING', isProcessing: false });
        sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
        if (recognition) {
          try { recognition.stop(); } catch(e) {}
        }
      };

      window.setTtsSpeaking = function(speaking) {
        isSpeakingTts = Boolean(speaking);
        commandTriggeredInUtterance = false;
        if (!speaking && shouldKeepListening) {
          var nodes = window.__temperaAudioNodes;
          if (nodes.audioContext && (nodes.audioContext.state === 'suspended' || nodes.audioContext.state === 'interrupted')) {
            try { nodes.audioContext.resume(); } catch(e) {}
          }
          // Verifica se a trilha do microfone foi encerrada pelo SO durante o TTS
          if (nodes.micStream) {
            var tracks = nodes.micStream.getTracks ? nodes.micStream.getTracks() : [];
            var ended = tracks.length === 0 || tracks[0].readyState === 'ended';
            if (ended && webSpeechBlocked) {
              startVoskListening();
            }
          }
        }
      };

      window.speakText = function(text, rate, pitch) {
        if (!('speechSynthesis' in window)) return;
        try {
          window.speechSynthesis.cancel();
          var utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'pt-BR';
          utterance.rate = rate || 1.0;
          utterance.pitch = pitch || 1.0;
          utterance.onstart = function() {
            window.setTtsSpeaking(true);
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });
          };
          utterance.onend = function() {
            window.setTtsSpeaking(false);
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
          };
          utterance.onerror = function() {
            window.setTtsSpeaking(false);
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
          };
          window.speechSynthesis.speak(utterance);
        } catch(e) {}
      };

      window.stopSpeaking = function() {
        window.setTtsSpeaking(false);
        if (window.speechSynthesis) {
          try { window.speechSynthesis.cancel(); } catch(e) {}
        }
      };

      window.simulateVoiceCommand = function(command, customText) {
        sendToApp({
          type: 'VOICE_COMMAND',
          command: command,
          transcript: customText || command,
          confidence: 1.0
        });
      };

      window.addEventListener('message', function(event) {
        try {
          var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (!data || !data.action) return;
          if (data.action === 'START_LISTENING') window.startListening();
          if (data.action === 'STOP_LISTENING') window.stopListening();
          if (data.action === 'SPEAK') window.speakText(data.text, data.rate, data.pitch);
          if (data.action === 'STOP_SPEAKING') window.stopSpeaking();
          if (data.action === 'SET_TTS_SPEAKING') window.setTtsSpeaking(data.speaking);
          if (data.action === 'SIMULATE_COMMAND' || data.action === 'SIMULATE') {
            window.simulateVoiceCommand(data.command, data.customText || data.text);
          }
        } catch(e) {}
      });

      function onInit() {
        sendToApp({ type: 'VOICE_READY', supported: true });
        // Inicia pré-carregamento silencioso do modelo Vosk em background
        if (typeof Vosk !== 'undefined') {
          preloadVoskEngine().catch(function() {});
        } else {
          setTimeout(function() {
            if (typeof Vosk !== 'undefined') {
              preloadVoskEngine().catch(function() {});
            }
          }, 800);
        }
      }

      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        onInit();
      } else {
        window.addEventListener('DOMContentLoaded', onInit);
      }
    })();
  </script>
</body>
</html>
`;
