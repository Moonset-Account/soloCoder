import { isDev } from '@builder.io/qwik/build';
import {
  createDOM,
  render,
  type RenderOptions,
} from '@builder.io/qwik';

export default function (opts: RenderOptions) {
  if (isDev) {
    for (const key of Object.keys(globalThis)) {
      if (!(key in window)) {
        (window as any)[key] = (globalThis as any)[key];
      }
    }
  }

  const doc = createDocument();
  const root = doc.documentElement;
  const head = doc.head;
  const body = doc.body;

  const result = render(root, opts.container!, {
    ...opts,
    containerTagName: undefined,
  });

  if (result) {
    const html = result.html;
    const bodyStart = html.indexOf('<body');
    const bodyEnd = html.indexOf('</body>');
    const headStart = html.indexOf('<head');
    const headEnd = html.indexOf('</head>');

    if (headStart > -1 && headEnd > -1) {
      const headContent = html.slice(headStart + 6, headEnd);
      head.innerHTML = headContent;
    }

    if (bodyStart > -1 && bodyEnd > -1) {
      const bodyContent = html.slice(bodyStart + 5, bodyEnd);
      body.innerHTML = bodyContent;
    }
  }

  return result;
}

function createDocument() {
  const doc = document.implementation.createHTMLDocument('');
  return doc;
}
