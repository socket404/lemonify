export function convertTime(duration: number): string {
  if (typeof duration !== "number" || isNaN(duration) || duration < 0) {
    return "00:00";
  }
  let seconds = Math.floor((duration / 1000) % 60),
    minutes = Math.floor((duration / (1000 * 60)) % 60),
    hours = Math.floor((duration / (1000 * 60 * 60)) % 24);

  const sHours = (hours < 10) ? "0" + hours : hours.toString();
  const sMinutes = (minutes < 10) ? "0" + minutes : minutes.toString();
  const sSeconds = (seconds < 10) ? "0" + seconds : seconds.toString();

  if (duration < 3600000) {
    return sMinutes + ":" + sSeconds;
  } else {
    return sHours + ":" + sMinutes + ":" + sSeconds;
  }
}


export function convertNumber(number: any, decPlaces: number): any {
  decPlaces = Math.pow(10, decPlaces);
  const abbrev = ["K", "M", "B", "T"];

  for (let i = abbrev.length - 1; i >= 0; i--) {
    const size = Math.pow(10, (i + 1) * 3);
    if (size <= number) {
      number = Math.round(number * decPlaces / size) / decPlaces;
      if ((number === 1000) && (i < abbrev.length - 1)) {
        number = 1;
        i++;
      }
      number += abbrev[i];
      break;
    }
  }
  return number;
}

export function chunk(arr: any[], size: number): any[][] {
  const temp: any[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    temp.push(arr.slice(i, i + size));
  }
  return temp;
}

export function convertHmsToMs(hms: string): number {
  const p = hms.trim().replace(/[. -]/g, ':').split(':');
  let s = 0, m = 1;

  while (p.length > 0) {
      const val = p.pop();
      if (val) s += m * parseInt(val, 10);
      m *= 60;
  }
  return s * 1000;
}
