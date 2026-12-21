import { grammar, normalize } from "./commands.mjs";
let modelPromise;
export function voiceControl(button, output, onCommand) {
  let session = null,
    timer;
  function message(value) {
    output.hidden = false;
    output.textContent = value;
  }
  function stop(reason = "Micrófono apagado") {
    const s = session;
    session = null;
    s?.stream?.getTracks().forEach((t) => t.stop());
    s?.node?.disconnect();
    s?.recognizer?.remove();
    s?.context?.close();
    button.setAttribute("aria-pressed", "false");
    button.title = "Control por voz";
    message(reason);
    clearTimeout(timer);
    timer = setTimeout(() => (output.hidden = true), 5500);
  }
  async function start(ready) {
    if (session) return;
    clearTimeout(timer);
    const s = (session = {});
    button.title = "Apagar micrófono";
    button.setAttribute("aria-pressed", "true");
    message("Esperando permiso del micrófono…");
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error("El micrófono necesita localhost o HTTPS");
      s.context = new AudioContext({ sampleRate: 16000 });
      await s.context.resume();
      if (session !== s) return;
      s.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          autoGainControl: false,
          noiseSuppression: false,
          channelCount: 1,
        },
      });
      if (session !== s) {
        s.stream.getTracks().forEach((t) => t.stop());
        return;
      }
      s.stream.getAudioTracks()[0].onended = () => {
        if (session === s) stop();
      };
      message("Preparando voz en español…");
      modelPromise ??= import("vosk-browser")
        .then((v) => v.createModel(import.meta.env.BASE_URL + "voz-es.tar.gz", -1))
        .catch((e) => {
          modelPromise = null;
          throw e;
        });
      const [model] = await Promise.all([
        modelPromise,
        s.context.audioWorklet.addModule(import.meta.env.BASE_URL + "voice-worklet.js"),
      ]);
      if (session !== s) return;
      s.recognizer = new model.KaldiRecognizer(s.context.sampleRate, grammar);
      s.recognizer.on("result", ({ result }) => {
        if (
          session !== s ||
          !result.text ||
          document.hidden ||
          document.querySelector("dialog").open
        )
          return;
        const words = normalize(result.text);
        if (words === "apagar microfono") {
          stop();
          return;
        }
        if (words === "[unk]") return;
        message(onCommand(words) || "Escuchando…");
      });
      s.recognizer.on("error", () => {
        if (session === s) stop("No se pudo reconocer la voz");
      });
      s.node = new AudioWorkletNode(s.context, "isla-mic");
      s.node.port.onmessage = (e) => {
        if (session === s && !document.hidden)
          s.recognizer.acceptWaveformFloat(e.data, s.context.sampleRate);
      };
      s.context
        .createMediaStreamSource(s.stream)
        .connect(s.node)
        .connect(s.context.destination);
      ready();
      message("Escuchando · Di «eco dos eco cuatro»");
    } catch (e) {
      if (session !== s) return;
      console.warn(e);
      stop(
        e.name === "NotAllowedError"
          ? "Permiso de micrófono denegado"
          : e.name === "NotFoundError"
            ? "No hay micrófono disponible"
            : "No se pudo activar la voz. Comprueba el micrófono y el navegador.",
      );
    }
  }
  window.addEventListener("pagehide", () => {
    if (session) stop();
  });
  return {
    start,
    stop,
    get active() {
      return !!session;
    },
  };
}
