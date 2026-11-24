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
      overflow: hidden;
      background-color: #0C0A09;
    }
    #webcam {
      position: absolute;
      width: 1px;
      height: 1px;
      opacity: 0;
      pointer-events: none;
    }
    #output_canvas {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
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
    <div id="loading_msg">Iniciando câmera e leitura de gestos...</div>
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
      var GESTURE_COOLDOWN_MS = 1000;
      var thumbsUpFrames = 0;
      var thumbsDownFrames = 0;
      var openPalmFrames = 0;

      function dist(p1, p2) {
        var dx = p1.x - p2.x;
        var dy = p1.y - p2.y;
        return Math.sqrt(dx * dx + dy * dy);
      }

      function showGestureFlash(gesture) {
        var text = '';
        if (gesture === 'THUMBS_UP' || gesture === 'SWIPE_RIGHT') text = '👍 Joinha: Próximo Passo';
        else if (gesture === 'THUMBS_DOWN' || gesture === 'SWIPE_LEFT') text = '👎 Deslike: Voltar Passo';
        else if (gesture === 'OPEN_PALM') text = '✋ Palma: Timer Pausar/Play';
        else text = gesture;

        gestureFlash.innerText = text;
        gestureFlash.classList.add('show');
        setTimeout(function() {
          gestureFlash.classList.remove('show');
        }, 1200);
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

      function getCoverCrop(vWidth, vHeight, cWidth, cHeight) {
        if (!vWidth || !vHeight || !cWidth || !cHeight) {
          return { sx: 0, sy: 0, sWidth: vWidth || 320, sHeight: vHeight || 240 };
        }
        var vRatio = vWidth / vHeight;
        var cRatio = cWidth / cHeight;
        var sx = 0, sy = 0, sWidth = vWidth, sHeight = vHeight;
        if (vRatio > cRatio) {
          sHeight = vHeight;
          sWidth = vHeight * cRatio;
          sx = (vWidth - sWidth) / 2;
          sy = 0;
        } else {
          sWidth = vWidth;
          sHeight = vWidth / cRatio;
          sx = 0;
          sy = (vHeight - sHeight) / 2;
        }
        return { sx: sx, sy: sy, sWidth: sWidth, sHeight: sHeight };
      }

      function drawLandmarks(landmarks, width, height) {
        ctx.save();
        ctx.clearRect(0, 0, width, height);

        var vw = video.videoWidth || 320;
        var vh = video.videoHeight || 240;
        var crop = getCoverCrop(vw, vh, width, height);

        // Desenhar imagem da câmera com proporção original preservada (sem esticar)
        try {
          ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, width, height);
        } catch(e) {}

        function mapLandmark(p) {
          var px = p.x * vw;
          var py = p.y * vh;
          var cx = ((px - crop.sx) / crop.sWidth) * width;
          var cy = ((py - crop.sy) / crop.sHeight) * height;
          return { x: cx, y: cy };
        }

        // Desenhar conexões
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 3;
        for (var i = 0; i < HAND_CONNECTIONS.length; i++) {
          var p1 = mapLandmark(landmarks[HAND_CONNECTIONS[i][0]]);
          var p2 = mapLandmark(landmarks[HAND_CONNECTIONS[i][1]]);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }

        // Desenhar pontos
        for (var j = 0; j < landmarks.length; j++) {
          var pt = mapLandmark(landmarks[j]);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, j % 4 === 0 ? 5 : 3.5, 0, 2 * Math.PI);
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
        var thumbMcp = landmarks[2];
        var thumbIp = landmarks[3];
        var thumbTip = landmarks[4];
        var indexMcp = landmarks[5];
        var indexPip = landmarks[6];
        var indexTip = landmarks[8];
        var middleMcp = landmarks[9];
        var middlePip = landmarks[10];
        var middleTip = landmarks[12];
        var ringMcp = landmarks[13];
        var ringPip = landmarks[14];
        var ringTip = landmarks[16];
        var pinkyMcp = landmarks[17];
        var pinkyPip = landmarks[18];
        var pinkyTip = landmarks[20];

        // Centro da mão (média do pulso e juntas dos dedos)
        var handX = (wrist.x + indexMcp.x + pinkyMcp.x) / 3;
        var handY = (wrist.y + indexMcp.y + pinkyMcp.y) / 3;

        // Escala da palma da mão (distância do pulso à base do dedo médio)
        var palmSize = dist(wrist, middleMcp);
        if (palmSize < 0.04) return;

        // 1. Checar se os 4 dedos principais estão enrolados (fechados) ou estendidos (abertos)
        var indexCurled = dist(indexTip, wrist) < dist(indexPip, wrist) * 1.08;
        var middleCurled = dist(middleTip, wrist) < dist(middlePip, wrist) * 1.08;
        var ringCurled = dist(ringTip, wrist) < dist(ringPip, wrist) * 1.08;
        var pinkyCurled = dist(pinkyTip, wrist) < dist(pinkyPip, wrist) * 1.08;

        var curledCount = (indexCurled ? 1 : 0) + (middleCurled ? 1 : 0) + (ringCurled ? 1 : 0) + (pinkyCurled ? 1 : 0);

        var indexOpen = dist(indexTip, wrist) > dist(indexPip, wrist) * 1.15;
        var middleOpen = dist(middleTip, wrist) > dist(middlePip, wrist) * 1.15;
        var ringOpen = dist(ringTip, wrist) > dist(ringPip, wrist) * 1.15;
        var pinkyOpen = dist(pinkyTip, wrist) > dist(pinkyPip, wrist) * 1.15;

        var openCount = (indexOpen ? 1 : 0) + (middleOpen ? 1 : 0) + (ringOpen ? 1 : 0) + (pinkyOpen ? 1 : 0);

        // 2. Análise do Polegar
        var thumbExtended = dist(thumbTip, thumbMcp) > palmSize * 0.45;
        // Joinha: polegar estendido para CIMA acima das juntas
        var isThumbUp = (thumbTip.y < thumbIp.y) && (thumbIp.y < thumbMcp.y) && (thumbTip.y < indexMcp.y - 0.04) && thumbExtended;
        // Deslike: polegar estendido para BAIXO abaixo das juntas
        var isThumbDown = (thumbTip.y > thumbIp.y) && (thumbIp.y > thumbMcp.y) && (thumbTip.y > indexMcp.y + 0.04) && thumbExtended;

        // 3. Determinação de Postura
        var currentPose = 'NEUTRAL';

        // Mão Fechada (Fist) -> 4 dedos enrolados e polegar guardado / neutro
        var isFist = (curledCount >= 3) && (!isThumbUp && !isThumbDown);

        if (isFist) {
          currentPose = 'FIST';
        } else if (curledCount >= 3 && isThumbUp) {
          currentPose = 'THUMBS_UP';
        } else if (curledCount >= 3 && isThumbDown) {
          currentPose = 'THUMBS_DOWN';
        } else if (openCount >= 4) {
          currentPose = 'OPEN_PALM';
        }

        sendToApp({
          type: 'HAND_STATUS',
          detected: true,
          pose: currentPose,
          x: handX,
          y: handY
        });

        // Atualizar texto e badge no canvas
        if (currentPose === 'THUMBS_UP') {
          statusBadge.className = 'badge';
          statusText.innerText = '👍 JOINHA DETECTADO';
        } else if (currentPose === 'THUMBS_DOWN') {
          statusBadge.className = 'badge';
          statusText.innerText = '👎 DESLIKE DETECTADO';
        } else if (currentPose === 'OPEN_PALM') {
          statusBadge.className = 'badge';
          statusText.innerText = '✋ PALMA ABERTA';
        } else if (currentPose === 'FIST') {
          statusBadge.className = 'badge no-hand';
          statusText.innerText = '✊ MÃO FECHADA (NEUTRO)';
        } else {
          statusBadge.className = 'badge';
          statusText.innerText = 'MÃO DETECTADA';
        }

        // Se estiver no cooldown, não dispara ação
        if (now - lastGestureTime < GESTURE_COOLDOWN_MS) {
          return;
        }

        // Se a mão estiver fechada ou neutra, NÃO faz nada e reseta contadores
        if (currentPose === 'FIST' || currentPose === 'NEUTRAL') {
          thumbsUpFrames = 0;
          thumbsDownFrames = 0;
          openPalmFrames = 0;
          return;
        }

        // Validação de estabilidade por frames consecutivos
        if (currentPose === 'THUMBS_UP') {
          thumbsUpFrames++;
          thumbsDownFrames = 0;
          openPalmFrames = 0;
          if (thumbsUpFrames >= 5) {
            lastGestureTime = now;
            thumbsUpFrames = 0;
            showGestureFlash('THUMBS_UP');
            sendToApp({ type: 'GESTURE', gesture: 'THUMBS_UP', confidence: 0.96 });
          }
        } else if (currentPose === 'THUMBS_DOWN') {
          thumbsDownFrames++;
          thumbsUpFrames = 0;
          openPalmFrames = 0;
          if (thumbsDownFrames >= 5) {
            lastGestureTime = now;
            thumbsDownFrames = 0;
            showGestureFlash('THUMBS_DOWN');
            sendToApp({ type: 'GESTURE', gesture: 'THUMBS_DOWN', confidence: 0.96 });
          }
        } else if (currentPose === 'OPEN_PALM') {
          openPalmFrames++;
          thumbsUpFrames = 0;
          thumbsDownFrames = 0;
          if (openPalmFrames >= 7) {
            lastGestureTime = now;
            openPalmFrames = 0;
            showGestureFlash('OPEN_PALM');
            sendToApp({ type: 'GESTURE', gesture: 'OPEN_PALM', confidence: 0.95 });
          }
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
          var vw = video.videoWidth || 320;
          var vh = video.videoHeight || 240;
          var crop = getCoverCrop(vw, vh, w, h);
          try {
            ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, w, h);
          } catch(e) {}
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
              'Câmera Indisponível<br>' +
              '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">Câmera indisponível neste modo.<br>Use os botões abaixo para navegar.</span>' +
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
            width: 480,
            height: 360
          });

          camera.start()
            .then(function() {
              sendToApp({ type: 'READY' });
            })
            .catch(function() {
              if (loadingMsg) {
                loadingMsg.innerHTML = '<div style="color:#FED74C;font-weight:800;font-size:11px;padding:8px;text-align:center;">' +
                  'Permissão de Câmera Necessária<br>' +
                  '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">Libere o acesso à câmera nas configurações do aparelho.<br>Use os botões abaixo para navegar.</span>' +
                  '</div>';
              }
              sendToApp({ type: 'READY' });
            });
        } catch (err) {
          if (loadingMsg) {
            loadingMsg.innerHTML = '<div style="color:#FED74C;font-weight:800;font-size:11px;padding:8px;text-align:center;">' +
              'Câmera Indisponível<br>' +
              '<span style="font-size:9px;color:#FFF9F2;font-weight:600;">Use os botões abaixo para navegar.</span>' +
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
