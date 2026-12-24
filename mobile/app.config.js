// Reads app.json and lets the deploy workflow set the sub-folder GitHub Pages serves the site from
// (for example EXPO_BASE_URL=/gym-buddy). Leave it unset for local development.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
