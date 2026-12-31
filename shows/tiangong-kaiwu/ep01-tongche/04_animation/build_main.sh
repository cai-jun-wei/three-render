#!/bin/sh
# main.js is assembled from parts; edit the parts, never main.js
cd "$(dirname "$0")/src" && cat head.js body1.js overlay.js body2.js hlcap.js body3.js > main.js
