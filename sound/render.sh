#!/bin/sh
# Render the stereo masters in an isolated copy of the upstream examples.
set -eu
cd "$(dirname "$0")/.."
root=$PWD
studio=${BLOOD_SOUND_DIR:-"$root/../blood-sound"}
revision=c9f7bd96ef55c3e8da36bf093099c1ed94ca916d
mkdir -p target
work=$(mktemp -d "$root/target/studio.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
git -C "$studio" archive -o "$work/source.tar" "$revision"
tar -xf "$work/source.tar" -C "$work"
cp sound/*.blood "$work/examples/sfx/"
cp sound/water.wav "$work/water.wav"
for unit in cues curve; do
    sed "s/^namespace winter$/namespace sounds_examples.ravine/" "app/$unit.blood" > "$work/examples/sfx/$unit.blood"
done
cd "$work"
export BLOOD_SOUND_SILENT=1
mkdir -p target
set -- examples/sfx/ravine.blood examples/sfx/river.blood examples/sfx/voice.blood examples/sfx/cues.blood examples/sfx/curve.blood examples/sfx/rift.blood
blood --db "$work/cache" check "$@"
blood --db "$work/cache" lint "$@"
blood --db "$work/cache" build sounds_examples.ravine.main -o target/ravine
./target/ravine
for name in ravine river gape snarl wail; do
    cp "target/$name.wav" "$root/target/"
    ffmpeg -loglevel error -y -i "target/$name.wav" -codec:a libmp3lame -b:a 192k "$root/site/$name.mp3"
done
