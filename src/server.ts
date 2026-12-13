import index from "../index.html";

const port = Number(process.env.PORT ?? 5187);
const server = Bun.serve({
  port,
  development: true,
  routes: {
    "/": index,
  },
});

console.log(`Very Angry Birds running at ${server.url}`);
