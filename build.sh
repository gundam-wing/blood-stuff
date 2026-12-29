#!/bin/sh
set -eu
cd "$(dirname "$0")"
shader_source() {
 sed '/^#include "vessels.glsl"$/{
 r shaders/vessels.glsl
 d
 }' "shaders/$1"
}
{
 echo 'namespace winter'
 for name in scene.vert scene.frag shadow.frag post.frag trout.vert trout.frag stamp.frag blank.frag spray.vert spray.frag; do
   printf "%s" "fn $(echo "$name" | tr . _)() -> str { r###\""
   shader_source "$name"
   echo '"### }'
 done
 for pair in shadow_vert:scene.vert trout_shadow_vert:trout.vert; do
   printf "%s" "fn ${pair%%:*}() -> str { r###\""
   shader_source "${pair#*:}" | sed '/^#version/a #define SHADOW'
   echo '"### }'
 done
} > app/shaders.blood
blood check
blood build winter.root --target wasm32-unknown-unknown --emit cdylib -o site/winter.wasm
