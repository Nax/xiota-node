#!/bin/sh

mkdir -p dist

emcc -Ixiota/include -Oz --closure 1 \
  -sENVIRONMENT=web,node \
  -sWASM=1 \
  -sEXPORT_ES6=1 \
  -sMODULARIZE=1 \
  -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sMALLOC=emmalloc \
  -sEXPORTED_RUNTIME_METHODS=HEAPU8 \
  -sEXPORTED_FUNCTIONS=_malloc,_free,_realloc,_xiota_CreateStream,_xiota_IndexStreamDict,_xiota_FreeStream,_xiota_SetInputBuffer,_xiota_SetOutputBuffer,_xiota_GetOutputSize,_xiota_GetTargetSize,_xiota_Encode,_xiota_Decode \
  xiota/src/libxiota/crc32.c \
  xiota/src/libxiota/decode.c \
  xiota/src/libxiota/encode.c \
  xiota/src/libxiota/stream.c \
  xiota/src/libxiota/util.c \
  -o dist/libxiota.js
