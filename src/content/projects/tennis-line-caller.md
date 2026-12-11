---
title: Tennis Line Caller
summary: Electronic line calling for tennis — six cameras, ball tracking and IN/OUT calls.
order: 2
poster: court
color: court
caption: T E N N I S
stack: [Python, OpenCV, YOLO / PyTorch, C++ / libcamera, GStreamer, FastAPI, React + TypeScript]
repo: https://github.com/gilatennis/tennis-line-caller
year: 2026
role: Solo — hardware, vision and web app
---

<!-- draft: Kevin to edit -->

I play a lot of tennis, and close line calls cause most of the arguments on court. Tennis Line Caller is my attempt at affordable electronic line calling, the kind of system pro tournaments use, built from small cameras and open-source computer vision.

## What it does

Six Raspberry Pi Zero 2 W boards with global-shutter cameras stand around the court and stream H.264 video over RTP to a central computer. That computer records the streams in sync, detects the ball in every frame with a YOLO model, finds where the ball bounced and calls it IN or OUT. A FastAPI backend and a React + TypeScript web app let you browse recorded takes and review each call.

## What was hard

Keeping six cameras in sync over Wi-Fi, and getting a fast, small ball out of every frame. The camera side is written in C++ on libcamera to keep latency low, and video moves through GStreamer pipelines. Turning ball positions from several angles into a reliable bounce point took the most iteration.

## What's next

Calling runs offline on recorded takes today. The next step is live calling during a match.
