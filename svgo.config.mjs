export default {
  multipass: true,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          // scripts/generate-icons.ts recolors layers by matching six-digit hex colors
          convertColors: { names2hex: true, shorthex: false, shortname: false },
          // Baking rotation into the paths rounds the half-circle bells and visibly shifts them
          convertPathData: { applyTransforms: false },
        },
      },
    },
  ],
};
