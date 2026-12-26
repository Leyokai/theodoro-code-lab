// Minimal browser shim for `util` required by JSCPP's `printf` dependency.
export function inspect(value: unknown): string {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function inherits(ctor: { prototype: object }, superCtor: { prototype: object }): void {
  ctor.prototype = Object.create(superCtor.prototype, {
    constructor: { value: ctor, enumerable: false, writable: true, configurable: true },
  });
}

export default { inspect, inherits };
