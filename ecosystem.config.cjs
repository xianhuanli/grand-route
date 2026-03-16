module.exports = {
  apps: [
    {
      name: 'grand-route-web',
      cwd: __dirname,
      script: 'npm',
      args: 'run start',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      autorestart: true,
      watch: false,
      max_restarts: 10,
    },
    {
      name: 'grand-route-scheduler',
      cwd: __dirname,
      script: 'npm',
      args: 'run scheduler',
      env: {
        NODE_ENV: 'production',
      },
      autorestart: true,
      watch: false,
      max_restarts: 10,
    },
  ],
};
