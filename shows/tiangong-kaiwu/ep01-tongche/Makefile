# EP01 筒车 — run from this folder. Needs: ../../../pipeline, node_modules/three at NODE_ROOT, fonts in 04_animation/src/fonts
PIPE   := ../../../pipeline
NODE_ROOT ?= $(CURDIR)
FRAMES ?= /tmp/ep01_frames
NOPROXY := env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u all_proxy -u ALL_PROXY
ENVV := PROJ=$(CURDIR) SRC=$(CURDIR)/04_animation/src QA=$(CURDIR)/07_qa NODE_ROOT=$(NODE_ROOT) FRAMES=$(FRAMES)
N := $(shell python3 -c "import json,math;print(math.ceil(json.load(open('04_animation/src/timeline.json'))['duration']*30))")

voice:      ## 1. TTS + word timings
	SCRIPT_DIR=01_script $(NOPROXY) python3 $(PIPE)/tts.py zh-CN-XiaoxiaoNeural +10% 05_audio/voice
timeline:   ## 2. caption phrases + retime map
	python3 05_audio/timeline.py && python3 05_audio/make_warp.py
build:      ## 3. assemble main.js
	./04_animation/build_main.sh
stills:     ## 4. QA stills, T=1.0,8.0,...
	$(ENVV) python3 $(PIPE)/render.py still $(T)
frames:     ## 5. full frame render, 2 workers
	mkdir -p $(FRAMES); $(ENVV) python3 $(PIPE)/render.py frames 30 0 $$(($(N)/2)) 99999 & \
	$(ENVV) python3 $(PIPE)/render.py frames 30 $$(($(N)/2)) $(N) 99999; wait
mix:        ## 6. sfx + music + loudness
	python3 05_audio/sfx.py
master:     ## 7. encode delivery master
	ffmpeg -y -framerate 30 -i $(FRAMES)/%05d.jpg -i 05_audio/mix.wav -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p \
	  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart /tmp/EP01_tongche_master.mp4 && \
	  mkdir -p 08_delivery/out && cp /tmp/EP01_tongche_master.mp4 08_delivery/out/
all: voice timeline build frames mix master
