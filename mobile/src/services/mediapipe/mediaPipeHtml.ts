/**
 * HTML + JavaScript autônomo contendo a engine do MediaPipe Hands.
 * Executa dentro de WebView (iOS/Android) ou iframe (Web) com aceleração por hardware.
 */
export const getMediaPipeHtml = (): string => `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Tempera MediaPipe Engine</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0C0A09;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    #container {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #webcam {
      position: absolute;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
      display: none;
    }
    #output_canvas {
      position: absolute;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
    }
    #status_overlay {
      position: absolute;
      top: 8px;
      left: 8px;
      right: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 10;
      pointer-events: none;
    }
    .badge {
      background: rgba(12, 10, 9, 0.82);
      border: 1.5px solid #22C55E;
      color: #22C55E;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.5px;
      padding: 3px 8px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .badge-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #22C55E;
    }
    .badge.no-hand {
      border-color: #FED74C;
      color: #FED74C;
    }
    .badge.no-hand .badge-dot {
      background: #FED74C;
    }
    #gesture_flash {
      position: absolute;
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: #FED74C;
      color: #0C0A09;
      font-size: 12px;
      font-weight: 900;
      padding: 6px 14px;
      border-radius: 20px;
      border: 2px solid #0C0A09;
      box-shadow: 2px 2px 0px #0C0A09;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease;
      pointer-events: none;
      z-index: 20;
      white-space: nowrap;
    }
    #gesture_flash.show {
      opacity: 1;
      transform: translateX(-50%) translateY(-4px);
    }
    #loading_msg {
      position: absolute;
      color: #FFF9F2;
      font-size: 11px;
      font-weight: 700;
      text-align: center;
      padding: 10px;
      z-index: 5;
    }
  </style>

  <!-- Polyfill para navigator.mediaDevices no WebView do iOS e Android -->
  <script>
    (function() {
      if (typeof window !== 'undefined') {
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
      }
    })();
  </script>

  <!-- Google MediaPipe Hands & Camera Utils Scripts -->
  <script src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js" crossorigin="anonymous"></script>
  <script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js" crossorigin="anonymous"></script>
</head>
<body>
  <div id="container">
    <video id="webcam" playsinline autoplay muted></video>
    <canvas id="output_canvas"></canvas>
    
    <div id="status_overlay">
      <div id="status_badge" class="badge no-hand">
        <div class="badge-dot"></div>
        <span id="status_text">AGUARDANDO MÃO</span>
      </div>
    </div>

    <div id="gesture_flash"></div>
    <div id="loading_msg">Iniciando câmera e MediaPipe...</div>
  </div>

  <script>
    (function() {
      var video = document.getElementById('webcam');
      var canvas = document.getElementById('output_canvas');
      var ctx = canvas.getContext('2d');
      var statusBadge = document.getElementById('status_badge');
      var statusText = document.getElementById('status_text');
      var gestureFlash = document.getElementById('gesture_flash');
      var loadingMsg = document.getElementById('loading_msg');

      function sendToApp(payload) {
        var str = JSON.stringify(payload);
        try {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(str);
          }
        } catch(e) {}
        try {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage(str, '*');
          }
        } catch(e) {}
      }

      // Expor simulação direta
      window.simulateGesture = function(gestureType) {
        showGestureFlash(gestureType);
        sendToApp({ type: 'GESTURE', gesture: gestureType, confidence: 0.99 });
      };

      var lastGestureTime = 0;
      var GESTURE_COOLDOWN_MS = 800;
      var historyX = [];
      var openPalmFrames = 0;

      function showGestureFlash(gesture) {
        var text = '';
        if (gesture === 'SWIPE_RIGHT') text = '👉 Próximo Passo';
        else if (gesture === 'SWIPE_LEFT') text = '👈 Voltar Passo';
        else if (gesture === 'OPEN_PALM') text = '✋ Timer Pausar/Play';
        else text = gesture;

        gestureFlash.innerText = text;
        gestureFlash.classList.add('show');
        setTimeout(function() {
          gestureFlash.classList.remove('show');
        }, 1100);
      }

      // Conexões dos 21 landmarks da mão
      var HAND_CONNECTIONS = [
        [0, 1], [1, 2], [2, 3], [3, 4],       // polegar
        [0, 5], [5, 6], [6, 7], [7, 8],       // indicador
        [5, 9], [9, 10], [10, 11], [11, 12],  // médio
        [9, 13], [13, 14], [14, 15], [15, 16],// anelar
        [13, 17], [17, 18], [18, 19], [19, 20],// mínimo
        [0, 17]                               // base da palma
      ];

      function drawLandmarks(landmarks, width, height) {
        ctx.save();
        ctx.clearRect(0, 0, width, height);

        // Desenhar imagem da câmera
        ctx.drawImage(video, 0, 0, width, height);

        // Desenhar conexões
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 3;
        for (var i = 0; i < HAND_CONNECTIONS.length; i++) {
          var p1 = landmarks[HAND_CONNECTIONS[i][0]];
          var p2 = landmarks[HAND_CONNECTIONS[i][1]];
          ctx.beginPath();
          ctx.moveTo(p1.x * width, p1.y * height);
          ctx.lineTo(p2.x * width, p2.y * height);
          ctx.stroke();
        }

        // Desenhar pontos
        for (var j = 0; j < landmarks.length; j++) {
          var p = landmarks[j];
          ctx.beginPath();
          ctx.arc(p.x * width, p.y * height, j % 4 === 0 ? 5 : 3.5, 0, 2 * Math.PI);
          ctx.fillStyle = j % 4 === 0 ? '#FED74C' : '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#0C0A09';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.restore();
      }

      function analyzeGestures(landmarks) {
        var now = Date.now();
        var wrist = landmarks[0];
        var indexTip = landmarks[8];
        var indexPip = landmarks[6];
        var middleTip = landmarks[12];
        var middlePip = landmarks[10];
        var ringTip = landmarks[16];
        var ringPip = landmarks[14];
        var pinkyTip = landmarks[20];
        var pinkyPip = landmarks[18];

        // Centro da mão (média do pulso e juntas dos dedos)
        var handX = (wrist.x + landmarks[5].x + landmarks[17].x) / 3;
        var handY = (wrist.y + landmarks[5].y + landmarks[17].y) / 3;

        sendToApp({
          type: 'HAND_STATUS',
          detected: true,
          x: handX,
          y: handY
        });

        // 1. Checar se a mão está com a palma totalmente aberta
        // Dedos abertos se a ponta está mais alta que a junta PIP
        var indexOpen = indexTip.y < indexPip.y;
        var middleOpen = middleTip.y < middlePip.y;
        var ringOpen = ringTip.y < ringPip.y;
        var pinkyOpen = pinkyTip.y < pinkyPip.y;
        var isAllOpen = indexOpen && middleOpen && ringOpen && pinkyOpen;

        // Histórico de posições para cálculo de swipe lateral
        historyX.push({ x: handX, time: now });
        if (historyX.length > 12) historyX.shift();

        // Se estiver no cooldown, não dispara novos gestos
        if (now - lastGestureTime < GESTURE_COOLDOWN_MS) {
          return;
        }

        // 2. Detecção de Swipe / Aceno Lateral
        if (historyX.length >= 6) {
          var oldest = historyX[0];
          var deltaX = handX - oldest.x;
          var deltaTime = (now - oldest.time) / 1000;
          var velocityX = deltaX / Math.max(deltaTime, 0.05);

          // Como o vídeo é espelhado (scaleX(-1)),
          // mover a mão do usuário para a DIREITA aumenta o handX no canvas espelhado
          var SWIPE_THRESHOLD = 0.18;
          var SWIPE_VELOCITY = 0.35;

          if (deltaX > SWIPE_THRESHOLD && velocityX > SWIPE_VELOCITY) {
            lastGestureTime = now;
            historyX = [];
            openPalmFrames = 0;
            showGestureFlash('SWIPE_RIGHT');
            sendToApp({ type: 'GESTURE', gesture: 'SWIPE_RIGHT', confidence: 0.92 });
            return;
          } else if (deltaX < -SWIPE_THRESHOLD && velocityX < -SWIPE_VELOCITY) {
            lastGestureTime = now;
            historyX = [];
            openPalmFrames = 0;
            showGestureFlash('SWIPE_LEFT');
            sendToApp({ type: 'GESTURE', gesture: 'SWIPE_LEFT', confidence: 0.92 });
            return;
          }
        }

        // 3. Detecção de Palma Aberta Parada (Open Palm para pausar/iniciar timer)
        if (isAllOpen) {
          openPalmFrames++;
          // Requer que a palma fique estável e aberta por ~8 frames (~250-300ms)
          if (openPalmFrames >= 8) {
            lastGestureTime = now;
            openPalmFrames = 0;
            historyX = [];
            showGestureFlash('OPEN_PALM');
            sendToApp({ type: 'GESTURE', gesture: 'OPEN_PALM', confidence: 0.95 });
            return;
          }
        } else {
          openPalmFrames = Math.max(0, openPalmFrames - 1);
        }
      }

      function onResults(results) {
        if (loadingMsg) {
          loadingMsg.style.display = 'none';
        }

        var w = canvas.clientWidth || 320;
        var h = canvas.clientHeight || 240;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          statusBadge.className = 'badge';
          statusText.innerText = 'MÃO DETECTADA';
          var landmarks = results.multiHandLandmarks[0];
          drawLandmarks(landmarks, w, h);
          analyzeGestures(landmarks);
        } else {
          statusBadge.className = 'badge no-hand';
          statusText.innerText = 'AGUARDANDO MÃO';
          openPalmFrames = 0;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(video, 0, 0, w, h);
          sendToApp({ type: 'HAND_STATUS', detected: false });
        }
      }

      function init() {
        if (typeof Hands === 'undefined' || typeof Camera === 'undefined') {
          setTimeout(init, 200);
          return;
        }

        var hands = new Hands({
          locateFile: function(file) {
            return 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/' + file;
          }
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.5
        });

        hands.onResults(onResults);

        var hasGetUserMedia = window.navigator &&
                              window.navigator.mediaDevices &&
                              typeof window.navigator.mediaDevices.getUserMedia === 'function';

        if (!hasGetUserMedia) {
          if (loadingMsg) {
            loadingMsg.innerHTML = '<div style="color:#FED74C;font-weight:800;font-size:11px;padding:8px;text-align:center;">' +
              'Modo Demonstração Ativo<br>' +
              '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">Câmera do WebView restrita no Expo Go.<br>Use os botões de simulação abaixo.</span>' +
              '</div>';
          }
          sendToApp({ type: 'READY' });
          return;
        }

        try {
          var camera = new Camera(video, {
            onFrame: async function() {
              await hands.send({ image: video });
            },
            width: 320,
            height: 240
          });

          camera.start()
            .then(function() {
              sendToApp({ type: 'READY' });
            })
            .catch(function(err) {
              if (loadingMsg) {
                loadingMsg.innerHTML = '<div style="color:#FED74C;font-weight:800;font-size:11px;padding:8px;text-align:center;">' +
                  'Modo Demonstração Ativo<br>' +
                  '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">' + (err.message || 'Permissão de câmera necessária') + '<br>Use os botões de teste rápido.</span>' +
                  '</div>';
              }
              sendToApp({ type: 'READY' });
            });
        } catch (err) {
          if (loadingMsg) {
            loadingMsg.innerHTML = '<div style="color:#FED74C;font-weight:800;font-size:11px;padding:8px;text-align:center;">' +
              'Modo Demonstração Ativo<br>' +
              '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">Use os botões de teste rápido.</span>' +
              '</div>';
          }
          sendToApp({ type: 'READY' });
        }
      }

      window.addEventListener('DOMContentLoaded', init);
      // Fallback se DOMContentLoaded já tiver disparado
      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        init();
      }
    })();
  </script>
</body>
</html>
`;
