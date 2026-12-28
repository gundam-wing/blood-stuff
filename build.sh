#!/bin/sh
set -eu
cd "$(dirname "$0")"
{
 echo 'namespace winter'
 for name in scene.vert scene.frag shadow.frag post.frag trout.vert trout.frag stamp.frag blank.frag spray.vert spray.frag; do
   printf "%s" "fn $(echo "$name" | tr . _)() -> str { r###\""
   cat "shaders/$name"
   echo '"### }'
 done
 for pair in shadow_vert:scene.vert trout_shadow_vert:trout.vert; do
   printf "%s" "fn ${pair%%:*}() -> str { r###\""
   sed '/^#version/a #define SHADOW' "shaders/${pair#*:}"
   echo '"### }'
 done
} > app/shaders.blood
blood check
blood build winter.root --target wasm32-unknown-unknown --emit cdylib -o site/winter.wasm
