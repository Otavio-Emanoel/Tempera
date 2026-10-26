/**
 * HTML + JavaScript autônomo contendo a engine de Reconhecimento e Síntese de Voz (Web Speech API).
 * Executa de forma isolada e segura dentro do WebView nativo ou iframe Web.
 */
export const getVoiceHtml = (): string => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Tempera Voice Engine</title>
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
</head>
<body>
  <script>
    (function() {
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
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[.,/#!$%^&*;:{}=\-_~()]/g, '')
          .trim();
      }

      function parseVoiceCommand(rawText) {
        var norm = normalizeText(rawText);

        // 1. Próximo Passo
        if (
          /\\b(proximo|avancar|avanca|avancar passo|proximo passo|seguir|adiante|passo seguinte|continua|continuar|passo)\\b/i.test(norm) &&
          !/\\b(anterior|voltar)\\b/i.test(norm)
        ) {
          return 'NEXT_STEP';
        }

        // 2. Passo Anterior
        if (
          /\\b(anterior|voltar|volta|retornar|passo anterior|recuar|atras)\\b/i.test(norm)
        ) {
          return 'PREV_STEP';
        }

        // 3. Repetir Instrução
        if (
          /\\b(repetir|repete|ler de novo|falar de novo|o que e pra fazer|repita|ler instrucao|leia)\\b/i.test(norm)
        ) {
          return 'REPEAT_STEP';
        }

        // 4. Timer: Iniciar / Pausar / Alternar
        if (/\\b(iniciar timer|comecar timer|play timer|iniciar cronometro|comecar cronometro)\\b/i.test(norm)) {
          return 'START_TIMER';
        }
        if (/\\b(pausar timer|parar timer|stop timer|pausar cronometro|parar cronometro)\\b/i.test(norm)) {
          return 'PAUSE_TIMER';
        }
        if (/\\b(timer|cronometro|cronometro agora|tempo)\\b/i.test(norm)) {
          return 'TOGGLE_TIMER';
        }

        // 5. Ingredientes
        if (/\\b(ingredientes|quais ingredientes|ingrediente|o que preciso|itens)\\b/i.test(norm)) {
          return 'READ_INGREDIENTS';
        }

        // 6. Concluir / Finalizar
        if (/\\b(finalizar|concluir|terminei|acabei|pronto|finalizar receita|concluir receita)\\b/i.test(norm)) {
          return 'FINISH_RECIPE';
        }

        // 7. Ajuda / Comandos
        if (/\\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\\b/i.test(norm)) {
          return 'HELP';
        }

        return 'UNKNOWN';
      }

      var recognition = null;
      var isListening = false;
      var shouldKeepListening = false;
      var hasRequestedMic = false;
      var activeMicStream = null;

      function releaseMic() {
        if (activeMicStream) {
          try {
            var tracks = activeMicStream.getTracks ? activeMicStream.getTracks() : [];
            for (var i = 0; i < tracks.length; i++) {
              tracks[i].stop();
            }
          } catch(e) {}
          activeMicStream = null;
        }
      }

      function ensureMicPermission(callback) {
        if (hasRequestedMic) {
          if (callback) callback();
          return;
        }
        if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
          navigator.mediaDevices.getUserMedia({ audio: true })
            .then(function(stream) {
              hasRequestedMic = true;
              // Stop stream immediately to release the microphone hardware.
              // We only needed getUserMedia to trigger the device/system permission dialog.
              try {
                var tracks = stream.getTracks ? stream.getTracks() : [];
                for (var i = 0; i < tracks.length; i++) {
                  tracks[i].stop();
                }
              } catch(e) {}
              if (callback) callback();
            })
            .catch(function(err) {
              hasRequestedMic = true;
              sendToApp({
                type: 'VOICE_ERROR',
                error: 'Permissão de microfone negada pelo sistema.'
              });
              if (callback) callback();
            });
        } else {
          hasRequestedMic = true;
          if (callback) callback();
        }
      }

      function initRecognition() {
        var SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognitionClass) {
          sendToApp({
            type: 'VOICE_ERROR',
            error: 'Reconhecimento por voz não suportado neste aparelho. Use a audiodescrição ou gestos.'
          });
          sendToApp({ type: 'VOICE_READY', supported: false });
          return;
        }

        try {
          if (recognition) {
            try { recognition.abort(); } catch(e) {}
          }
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
            if (shouldKeepListening) {
              setTimeout(function() {
                if (shouldKeepListening && !isListening && recognition) {
                  try {
                    recognition.start();
                  } catch(e) {
                    try {
                      initRecognition();
                      if (recognition) recognition.start();
                    } catch(err) {}
                  }
                }
              }, 200);
            } else {
              releaseMic();
              sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
            }
          };

          recognition.onerror = function(event) {
            releaseMic();
            if (event.error === 'service-not-allowed' || event.error === 'network') {
              shouldKeepListening = false;
              isListening = false;
              sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
              sendToApp({
                type: 'VOICE_ERROR',
                error: 'Reconhecimento por voz indisponível no WebView deste aparelho. Use a audiodescrição ou gestos pela câmera.'
              });
              return;
            }
            if (event.error === 'not-allowed') {
              shouldKeepListening = false;
              isListening = false;
              sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
              sendToApp({
                type: 'VOICE_ERROR',
                error: 'Permissão de microfone negada nas configurações do aparelho.'
              });
              return;
            }
            if (event.error !== 'no-speech') {
              sendToApp({ type: 'VOICE_ERROR', error: 'Microfone: ' + event.error });
            }
          };

          recognition.onresult = function(event) {
            var finalTranscript = '';
            var interimTranscript = '';

            for (var i = event.resultIndex; i < event.results.length; ++i) {
              var item = event.results[i];
              if (item.isFinal) {
                finalTranscript += item[0].transcript;
              } else {
                interimTranscript += item[0].transcript;
              }
            }

            var text = (finalTranscript || interimTranscript).trim();
            if (text) {
              sendToApp({
                type: 'VOICE_TRANSCRIPT',
                text: text,
                isFinal: !!finalTranscript
              });
            }

            if (finalTranscript) {
              var cmd = parseVoiceCommand(finalTranscript);
              sendToApp({
                type: 'VOICE_COMMAND',
                command: cmd,
                transcript: finalTranscript,
                confidence: 0.95
              });
            }
          };

          sendToApp({ type: 'VOICE_READY', supported: true });
        } catch(err) {
          sendToApp({ type: 'VOICE_READY', supported: false });
        }
      }

      window.startListening = function() {
        shouldKeepListening = true;
        sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: true });
        ensureMicPermission(function() {
          if (!recognition) {
            initRecognition();
          }
          if (recognition && !isListening) {
            try {
              recognition.start();
            } catch(e) {
              setTimeout(function() {
                if (shouldKeepListening && !isListening && recognition) {
                  try { recognition.start(); } catch(err) {}
                }
              }, 300);
            }
          }
        });
      };

      window.stopListening = function() {
        shouldKeepListening = false;
        isListening = false;
        releaseMic();
        sendToApp({ type: 'VOICE_LISTENING_STATE', isListening: false });
        if (recognition) {
          try {
            recognition.stop();
          } catch(e) {}
        }
      };

      window.speakText = function(text, rate, pitch) {
        if (!window.speechSynthesis) return;
        try {
          window.speechSynthesis.cancel();
          var utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'pt-BR';
          utterance.rate = rate || 1.0;
          utterance.pitch = pitch || 1.0;

          utterance.onstart = function() {
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });
          };
          utterance.onend = function() {
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
          };
          utterance.onerror = function() {
            sendToApp({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
          };

          window.speechSynthesis.speak(utterance);
        } catch(e) {}
      };

      window.stopSpeaking = function() {
        if (window.speechSynthesis) {
          try {
            window.speechSynthesis.cancel();
          } catch(e) {}
        }
      };

      window.simulateVoiceCommand = function(commandType, customText) {
        var text = customText || commandType;
        sendToApp({
          type: 'VOICE_TRANSCRIPT',
          text: text,
          isFinal: true
        });
        sendToApp({
          type: 'VOICE_COMMAND',
          command: commandType,
          transcript: text,
          confidence: 0.99
        });
      };

      // Recebe mensagens enviadas via postMessage ou injectJavaScript
      window.addEventListener('message', function(event) {
        try {
          var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (!data) return;
          if (data.action === 'START_LISTENING') {
            window.startListening();
          } else if (data.action === 'STOP_LISTENING') {
            window.stopListening();
          } else if (data.action === 'SPEAK' && data.text) {
            window.speakText(data.text, data.rate, data.pitch);
          } else if (data.action === 'STOP_SPEAKING') {
            window.stopSpeaking();
          } else if (data.action === 'SIMULATE' && data.command) {
            window.simulateVoiceCommand(data.command, data.text);
          }
        } catch(e) {}
      });

      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        initRecognition();
      } else {
        window.addEventListener('DOMContentLoaded', initRecognition);
      }
    })();
  </script>
</body>
</html>
`;
