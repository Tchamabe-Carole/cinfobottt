


// Play pico2wave audio from backend in browser

let currentAudio: HTMLAudioElement | null = null;
let enabled = true;

const speakWithBackend = async (
  text: string,
  lang: string = "en-GB",
  volume: number = 1.2,
  speed: number = 0.9
) => {
  if (!enabled) return;
  try {
    const response = await fetch("http://localhost:5000/api/speech/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang })
    });
    if (!response.ok) throw new Error("TTS backend error");
    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    const audio = new Audio(audioUrl);
    audio.volume = 1.0; // Make sound very audible
    currentAudio = audio;
    audio.play();
    audio.onended = () => {
      URL.revokeObjectURL(audioUrl);
      if (currentAudio === audio) currentAudio = null;
    };
  } catch (error) {
    console.error("TTS Backend Error:", error);
  }
};

const stop = () => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
};

const toggleEnabled = (state: boolean) => {
  enabled = state;
  if (!enabled) stop();
};

export default { speak: speakWithBackend, stop, toggleEnabled };
