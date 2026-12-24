export const COLORS = {
  space: 0x10163a,
  ink: 0x1b2350,
  cream: 0xf7f5ff,
  red: 0xff4d74,
  yellow: 0xffd34d,
  blue: 0x2b8fc4,
  mint: 0x7fe3c6,
  pale: 0xcfd8ff,
  rock: 0x7f86b8,
  white: 0xffffff,
};

export const CONFETTI = [COLORS.red, COLORS.yellow, COLORS.mint, 0x68aee8, 0xb7a3ea, COLORS.cream];

/** The shades each planet or island needs, all made from its one main colour. */
export function shadesOf(color) {
  const base = new THREE.Color(color);
  const times = amount => base.clone().multiplyScalar(amount);
  const css = shade => '#' + shade.getHexString();
  return {
    main: css(base),
    text: css(times(.36)),
    underside: css(times(.55)),
    crater: times(.84).getHex(),
    pad: base.clone().lerp(new THREE.Color(0xffffff), .5).getHex(),
    stripes: [.8, .66, .92, .58, .74].map(amount => css(times(amount))),
  };
}
