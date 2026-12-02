const appJson = require('./app.json');

module.exports = () => {
  const isGitHubPages = process.env.GITHUB_PAGES === 'true';

  return {
    ...appJson.expo,
    web: {
      bundler: 'metro',
      output: 'single',
    },
    experiments: {
      ...appJson.expo.experiments,
      ...(isGitHubPages ? { baseUrl: '/airsawah' } : {}),
    },
  };
};
