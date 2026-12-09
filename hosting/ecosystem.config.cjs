// pm2 process file.
//
//   npm install -g pm2
//   pm2 start hosting/ecosystem.config.cjs
//   pm2 save
//
// Adjust cwd to the folder where you extracted the ZIP.
module.exports = {
  apps: [
    {
      name: "zouchan",
      cwd: __dirname + "/..",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000 -H 127.0.0.1",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "700M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
