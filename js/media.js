// Real footage, when you have it. Leave a field empty to keep the drawn character.
// Put the files in /media and fill in the names, e.g. photo: 'media/vikram.jpg'.
//   photo  - a head-and-shoulders photo (square works best). Used on cards and the cast screen.
//   video  - one interview clip, looped while the suspect talks (muted; the game shows subtitles).
//   lines  - optional: one video clip per statement, in the same order as the lines in case.js.
//   voice  - one audio file per statement (mp3). Swap these for the actors' own recordings.
window.MEDIA = {
  vikram: { photo: '', video: '', lines: [], voice: ['audio/vikram-1.mp3', 'audio/vikram-2.mp3', 'audio/vikram-3.mp3'] },
  vivek: { photo: '', video: '', lines: [], voice: ['audio/vivek-1.mp3', 'audio/vivek-2.mp3', 'audio/vivek-3.mp3'] },
  kabir: { photo: '', video: '', lines: [], voice: ['audio/kabir-1.mp3', 'audio/kabir-2.mp3', 'audio/kabir-3.mp3'] },
  tanya: { photo: '', video: '', lines: [], voice: ['audio/tanya-1.mp3', 'audio/tanya-2.mp3', 'audio/tanya-3.mp3'] },
  sana: { photo: '', video: '', lines: [], voice: ['audio/sana-1.mp3', 'audio/sana-2.mp3', 'audio/sana-3.mp3'] },
  // tape: a 16-second 16:9 clip of the real anchor reading the four lines (opening broadcast). Leave '' to use the drawn studio.
  meera: { tape: '', voice: ['audio/meera-1.mp3', 'audio/meera-2.mp3', 'audio/meera-3.mp3', 'audio/meera-4.mp3'] }
};
