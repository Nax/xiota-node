/* @ts-ignore */
import libxiota from "./libxiota.js";

const Module = await libxiota();

const registry = new FinalizationRegistry((stream: number) => {
  Module._xiota_FreeStream(stream);
});

export class XiotaStream {
  private _stream: number;

  constructor(buffer: Uint8Array) {
    const bufferPtr = Module._malloc(buffer.length);
    Module.HEAPU8.set(buffer, bufferPtr);
    this._stream = Module._xiota_CreateStream(bufferPtr, buffer.length);
    Module._free(bufferPtr);
    registry.register(this, this._stream);
  }

  encode(input: Uint8Array): Uint8Array {
    const buffers: Uint8Array[] = [];
    const inputPtr = Module._malloc(input.length);
    Module.HEAPU8.set(input, inputPtr);
    Module._xiota_SetInputBuffer(this._stream, inputPtr, input.length);
    const outputSize = 65536;
    const outputPtr = Module._malloc(outputSize);

    for (;;) {
      Module._xiota_SetOutputBuffer(this._stream, outputPtr, outputSize);
      const result = Module._xiota_Encode(this._stream);
      const outSize = Module._xiota_GetOutputSize(this._stream);
      if (outSize > 0) {
        const output = new Uint8Array(Module.HEAPU8.subarray(outputPtr, outputPtr + outSize));
        buffers.push(output);
      }
      if (result === 0) {
        break;
      }
    }
    Module._free(inputPtr);
    Module._free(outputPtr);

    const totalSize = buffers.reduce((sum, buf) => sum + buf.length, 0);
    const output = new Uint8Array(totalSize);
    let offset = 0;
    for (const buf of buffers) {
      output.set(buf, offset);
      offset += buf.length;
    }

    return output;
  }

  decode(delta: Uint8Array): Uint8Array {
    const deltaPtr = Module._malloc(delta.length);
    Module.HEAPU8.set(delta, deltaPtr);

    const targetSize = Module._xiota_GetTargetSize(deltaPtr);
    const outputPtr = Module._malloc(targetSize);

    Module._xiota_SetInputBuffer(this._stream, deltaPtr, delta.length);
    Module._xiota_SetOutputBuffer(this._stream, outputPtr, targetSize);

    const result = Module._xiota_Decode(this._stream);
    if (result !== 0) {
        Module._free(deltaPtr);
        Module._free(outputPtr);
        throw new Error(`xiota_Decode failed: ${result}`);
    }

    const output = new Uint8Array(Module.HEAPU8.subarray(outputPtr, outputPtr + targetSize));
    Module._free(deltaPtr);
    Module._free(outputPtr);
    return output;
  }
}
