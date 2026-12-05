import '@testing-library/jest-dom/vitest';

// Prevent jsdom navigation errors from anchor clicks in export tests
const originalClick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
  if (this.href?.startsWith('blob:')) {
    return;
  }
  return originalClick.call(this);
};

// jsdom does not implement URL.createObjectURL (and jsdom 31's partial
// support crashes on Blobs created in the vitest environment). The export
// tests mock the Image constructor, so a deterministic object-URL shim is
// all renderToImage needs to resolve its image promise.
let objectUrlCounter = 0;
const objectUrls = new Set<string>();
URL.createObjectURL = (blob: Blob) => {
  void blob;
  const url = `blob:test-object-url-${++objectUrlCounter}`;
  objectUrls.add(url);
  return url;
};
URL.revokeObjectURL = (url: string) => {
  objectUrls.delete(url);
};

if (!Blob.prototype.text) {
  Object.defineProperty(Blob.prototype, 'text', {
    value: function text(this: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    },
    writable: true,
    configurable: true,
  });
}
