import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

const base = process.env.EXPO_BASE_URL ?? "";

const registerSw = `
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("${base}/sw.js", { scope: "${base}/" }).catch(function () {});
  });
}`;

export default function Root({ children }: PropsWithChildren) {
  // The router hands the app scripts and styles to this wrapper; they must be rendered or the app never starts.
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <title>Gym Buddy</title>
        <meta name="description" content="Clients, sessions, workout and diet plans for trainers and members." />
        <meta name="theme-color" content="#000000" />
        <link rel="manifest" href={`${base}/manifest.json`} />
        <link rel="icon" href={`${base}/favicon.ico`} />
        <link rel="apple-touch-icon" href={`${base}/icons/apple-touch-icon.png`} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Gym Buddy" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <ScrollViewStyleReset />
        <script dangerouslySetInnerHTML={{ __html: registerSw }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
