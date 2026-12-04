// https://stackoverflow.com/questions/3452546/how-do-i-get-the-youtube-video-id-from-a-url
export function getYoutubeIdFromUrl(url: string): string {
  return url.match(/.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#&?]*).*/)?.[1] ?? "";
}

export function embed(video: string): string {
  return `https://www.youtube.com/embed/${getYoutubeIdFromUrl(video)}`;
}

export function getThumbnailFromId(id: string): string {
  return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
}

/** The full-size thumbnail; YouTube answers with a tiny placeholder when a video has none. */
export function getLargeThumbnailFromId(id: string): string {
  return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
}

// https://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
export function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length;
  while (currentIndex !== 0) {
    const randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    const current = array[currentIndex] as T;
    array[currentIndex] = array[randomIndex] as T;
    array[randomIndex] = current;
  }
  return array;
}
