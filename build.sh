#!/bin/sh
set -eu
cd "$(dirname "$0")"
{
 echo 'namespace winter'
 for name in scene.vert scene.frag shadow.frag post.frag; do
   printf "%s" "fn $(echo "$name" | tr . _)() -> str { r###\""
   cat "shaders/$name"
   echo '"### }'
 done
 printf "%s" 'fn shadow_vert() -> str { r###"'
 sed '/^#version/a #define SHADOW' shaders/scene.vert
 echo '"### }'
} > app/shaders.blood
blood check
blood build winter.root --target wasm32-unknown-unknown --emit cdylib -o site/winter.wasm
