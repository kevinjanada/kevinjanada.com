+++
date = '2026-06-10T14:22:03+07:00'
draft = false
title = 'Basic Fmod Unity Integration'
+++

In this post i talk about what FMod is and how to use it for Unity game development projects.

## What is FMod

FMod is a set of software tools for adding sound and music to video games.
FMod Studio is a desktop application where you can create and modify sounds, just like a DAW for music production.
It has built in effects like reverbs, distortions, EQ, etc.

What makes it different from a DAW is that it has features specific to Game development.
The most basic Game specific feature is Events. With this feature, you create events and assign sounds to them.

For example, you can create a "walking_on_wooden_floor" event, and assign the sound of walking steps on wooden floor.
Then, from the game code, you can call this event when your character is walking on a wooden surface, and play the assigned sound.

## FMod for Unity

FMod has an official plugin for Unity that makes integrating sounds to your Unity games really easy.

It even supports realtime edits, so you can tweak your sounds from FMod studio while playing the game.

## The Basics - FMod Studio Events

To show some basic FMod-Unity integrations, i created a simple Brick Breaker game i call "Bird Breaker".
Instead of Bricks, we will be breaking birds with a tennis ball.

If you want to follow along, you can clone the repository here: https://github.com/kevinjanada/bird-breaker

{{< figure src="/images/bird-breaker-menu.png" caption="Bird Breaker Menu" >}}

### Events

The game has 4 screens; a SplashScreen, GameMenuScreen, GameScreen, and GameOverScreen.
In each screen, except for the SplashScreen, we will play a background music. To do this, let's create 3 events in FMod Studio.

To quickly create events in FMod studio, with the events tab active, right click on the sidebar and select 2D timeline under event presets.
Since this is a 2D game, we won't need 3D features yet. Here, select 2D timeline instead of 2D action because we will be making edits to the sounds.
If you just need to play the sound with minimal edits, you can use the 2D action instead.

{{< figure src="/images/fmod-event-2d-timeline-menu.png" caption="FMod event 2D timeline Menu" >}}

Right Click on the New Event and select rename, or double click to rename the event. Create 3 events and name them `game-menu-bgm`, `game-bgm`, `game-over-bgm`.

{{< figure src="/images/fmod-3-events.png" caption="FMod event 2D timeline View" >}}

Now we need to prepare the sound files to associate to these events.

### Assets

Here are the sounds and music we'll be using:

- bird-breaker-game-menu-bgm.wav
{{< audio src="/audio/bird-breaker/bird-breaker-game-menu-bgm.wav" >}}

- bird-breaker-game-bgm.wav
{{< audio src="/audio/bird-breaker/bird-breaker-game-bgm.wav" >}}

- bird-breaker-gameover-bgm.wav
{{< audio src="/audio/bird-breaker/bird-breaker-gameover-bgm.wav" >}}

And some bird sounds i recorded using my phone. They don't sound quite loud enough, but we will fix that using FMod Studio.

- birds.wav
{{< audio src="/audio/bird-breaker/birds.wav" >}}

- birds-2.wav
{{< audio src="/audio/bird-breaker/birds-2.wav" >}}

To import the sound files, click on the Assets Tab, and just drag and drop the files there.

{{< figure src="/images/fmod-drag-assets.png" caption="FMod Assets" >}}


### Assigning Sounds to Events

Let's start assigning sounds to the events.
We will start with the game menu screen. Click on `game-menu-bgm` event, to make it active.
Then click on the Assets tab and drag and drop `bird-breaker-game-menu-bgm.wav` to the timeline.
Drag and drop `birds.wav` as well, we'll add some birds background sounds mixed with the bgm.
Make sure that each sound files are in separate tracks. Your screen should be something like this.

{{< figure src="/images/fmod-game-menu-bgm-assign-assets.png" caption="FMod event timeline with 2 audio tracks" >}}

I want the bird sounds to repeat itself throughout the BGM, so i will cutout the silent parts and duplicate it across the track to match the BGM track length.
To cutout the silent parts you just hover your mouse over the bird clip's right side, click and drag to the left. Then right click on the shortened clip, to copy.
And right click on an empty area on the timeline and select paste, to place a copy of that clip.

I'll also increase the gain to make it sound a bit louder. Use the gain knob to tweak the volume up. Click and drag the volume knob to increase or decrease the gain level.
In this case, i'll increase the volume up to 4.00 db.

{{< figure src="/images/fmod-game-menu-bgm-mix.png" caption="FMod game menu mix" >}}

We also need this sound to be looping, so to do this right click on the black bar above the tracks and select "Add Loop Region".

{{< figure src="/images/add-loop-region.png" caption="FMod add loop region" >}}

Then drag and adjust the loop region to cover your entire tracks.

{{< figure src="/images/game-menu-bgm-with-loop-region.png" caption="FMod game menu bgm with loop region" >}}

Try clicking the play button, the music should play in a loop indefinitely.

Now we just have 1 more step before we can start integrating our music to our game.

### Banks

In FMod, events are grouped into banks. FMod's unity integration allows us to configure which banks are loaded to the game when they are needed.
This helps with saving memory space by not load sounds currently unused in the game.

Let's assign our game-menu-bgm event to a bank. Let's call this bank `bgm`.

{{< figure src="/images/create-new-bank.png" caption="FMod create new bank" >}}

You should see the `game-menu-bgm` event under your newly create `bgm` bank.

{{< figure src="/images/game-menu-bgm-in-bank.png" caption="FMod create new bank" >}}

Now we need to build our event bank so that Unity can read them. You can have specific build settings for different platforms, but we're not going to talk about that now.

But we do need our build to be discoverable by Unity editor. To make this easy, we can set our build path to our Unity project path. By setting it up this way, every time we update and rebuild our sounds, it will automatically be detected by Unity.
We save time by not manually copy and paste them.

Open the `preferences` menu under `FMOD Studio -> preferences` on the menu bar for mac. For windows it should be under `edit -> preferences`. Go to the `Build` tab and set `Built banks output directory` to your unity project path, and create an `FMOD` directory so the files are neatly organized.

{{< figure src="/images/fmod-preferences-build-path.png" caption="FMod preferences build path" >}}

And finally build the banks by click `file -> build`

{{< figure src="/images/fmod-build.png" caption="FMod build" >}}

If you did this, then well done! You created a complete sound bank ready to use for your Unity project. Let's Integrate it to the Unity project.


## FMod Unity Integration

### FMod Unity Plugin Setup

Go to https://www.fmod.com/download and expand the FMOD for Unity section.
Download the Unity Verified version. As of now the Unity Verified version is 2.03.
Once downloaded, go to Unity Editor and import the package through the `Asset -> Import Package -> Custom Package` menu and select the downloaded fmodstudio unitypackage.
The file name should be something like fmodstudio20313.unitypackage. Maybe a bit different for you depending on the version you downloaded.

{{< figure src="/images/unity-import-custom-package.png" caption="Unity import custom package" >}}

Once you selected the right package, unity will show you a window with the package contents to be imported.

{{< figure src="/images/unity-import-fmod-unitypackage.png" caption="Unity import fmod package" >}}

Click on import and you'll see an FMOD wizard window popup. Just click Start on the welcome screen. And click next until you're at the linking section.
Here you want to click on Single Platform Build, and select the `FMOD/Desktop` build directory. This is the generated build by FMod studio.

{{< figure src="/images/unity-fmod-link-build.png" caption="Unity import fmod package" >}}

If you successfully pointed to the correct path, the wizard should detect your build files and it should show a green check mark.

{{< figure src="/images/unity-fmod-link-build-success.png" caption="Unity import fmod package" >}}

On the next steps, just follow the recommendations given by the wizard. You should see green check marks when everything is setup correctly.
Now you can just click close to exit the wizard.

{{< figure src="/images/unity-fmod-wizard-success.png" caption="Unity fmod wizard success" >}}

### Playing Events Unity

We are finally at the fun part where we can finally hear our music inside our game.

To make Unity play our music in the scene, activate the `MainMenu` scene first and create an empty `GameObject` on the hierarchy window.
I'm naming it `BGM`.

{{< figure src="/images/unity-create-bgm-gameobject.png" caption="Unity create BGM gameobject" >}}

Once you done that, go to the Inspector section and add the `FMOD Studio Event Emitter` component.

{{< figure src="/images/unity-add-fmod-studio-event-emitter-component.png" caption="Unity add fmod studio event emitter component" >}}

You can click on the folder icon to browse your FMOD events.

{{< figure src="/images/unity-fmod-events-browser.png" caption="Unity FMOD events browser" >}}

Drag and drop the `game-menu-bgm` event to the Event input. For `Event Play Trigger` select `Object Start`, and for `Event Stop Trigger` select `Object Destroy`.
The setup should look like this.

{{< figure src="/images/unity-fmod-event-emitter-setup.png" caption="Unity FMOD event emitter setup" >}}

Now play the game, and you should hear the music bgm in your game.

## That's it

And that's it, you have successfully integrated a sound event to you unity game.
But this is just scratching the surface, FMod has many more features that we have not explored yet.

Thanks for reading and stay tuned for more posts on Game Audio.

---

If this post was helpful to you, consider donating. Your donation helps me a lot to continue writing. Thank you!

