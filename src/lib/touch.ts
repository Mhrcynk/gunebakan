/** Son dokunuş: kutu ancak parmak bir süredir ekranda değilken kapanır, altındaki düğme parmağın altından kaymaz */
let last = 0;
export const touched = () => {
  last = Date.now();
};
/** Kaç ms daha beklenmeli */
export const restLeft = (rest = 1600) => Math.max(0, last + rest - Date.now());
