# Portfolio character usage

All four placements play exported scene JSON through `@posecraft/runtime`. The website owns `wwwzard*.scene.json`; the vendored runtime archive contains no artwork or Studio. Adapters load lazily, dispose on unmount and use shared reduced-motion and offscreen suspension. Existing images remain loading/failure fallbacks.

## Interactions

- Home: click the laptop to move the lid while Wwwzard pulls his hands clear, reacts and then reopens it. Anger has no visible meter. Repeated closures increase the saved anger variable; he calms down through breathing. Move the mouse quickly near the plant to bend its leaves. Quiet work includes trackpad use, scrolling and sighing.
- Stories: the first visible page turn starts after 2.2 seconds. Click the book for another turn.
- Projects: the first model inspection starts after 2.6 seconds. Click the model to request an inspection.
- Contact: typing moves his hands; validation errors bring his hands to his face. Completing three required fields opens the casement with a gust and prepares a paper plane. All keys use his free hand while he holds it. Sending throws it through the aperture. Success closes the window, then leads to closing the laptop and a nap. A failed send retrieves another plane and leaves the window open for retry. New input or a wake interaction opens it again. Failure preserves the draft. The plant and window come from the same room artwork as Home.

Enter or Space on the focused illustration triggers its main interaction. There are no mood/status controls on the website.

## Contact signals

The renderer receives `ready`, `typing`, `almost-done`, `sending`, `sent`, or `error`. It never receives field contents. Focus stays ready. Input signals typing; 450 ms without input or blur clears it. Completion counts nonempty name, contact information, subject and message. Native validation and actual submission state drive errors and success. The illustration never sends a message itself.

The authored graph handles interruptions, held-plane continuity, fast submission results and waking during sleep. Repeated current-state events do not restart the gesture.

## Update and verify

Author scenes in Posecraft Studio, or regenerate using `npm run export:wwwzard` and `npm run export:portfolio` in Posecraft. Copy the matching JSON here and build the portfolio. Scene-only updates need no runtime release. Nearby hover radius and direction are shared runtime features, editable and saved in Studio.

Posecraft's `test/portfolio-interactions-browser.mjs`, `test/portfolio-contact-story-browser.mjs`, `test/portfolio-scenes-browser.mjs` and `test/portfolio-scenes-studio.mjs` cover actual page interactions, mocked submission, responsive layouts and authoring roundtrips. Run `node --test apps/portfolio/src/characters/usage.test.js` from the website repository for intent coverage. Tests must intercept backend requests rather than deliver messages.

Desktop and phone-width layouts were reviewed. Physical-phone performance remains unverified. The LAN preview is local delivery, not live-site deployment.
## Page travel

Menu order is Home, Projects, Stories, Contact. Later pages push left and earlier pages push right; Back uses the same relationship. `motion/RouteMotion.jsx` supplies normalized depart/arrive progress to the public runtime. Movement ends at 638 ms and the character settles over the rest of an 850 ms transition. Header and navigation remain in place.

The clips and actor bindings are saved in each scene's `hostTransition` field and editable through Studio's Page motion panel. `characters/transport.js` registers live players and lends the existing illustration mount to the inert outgoing page, retaining its pose and disposing it after travel. Rapid navigation, reduced motion, resize and tab hiding clear the previous transition. No form handlers are attached to the outgoing copy.
Torso contours and foliage now lean and rebound with travel. The pot, lower robe and hand contacts stay anchored. Adapters pass `hostMotion:false` because they already supply explicit page progress; the default runtime behavior still samples host movement. Reusing renderers avoids rebuilding rigs on departure, and playing scenes apply progress on their next scheduled frame.

Contact physical keys are mapped locally to bounded hand offsets. Q/A/Z move the left hand; Backspace holds the right until release. The runtime receives no text or key history. `contact-keyboard.js` scopes input to the form, releases on blur/submission/visibility loss, and removes timers/listeners on unmount. Software input uses bounded short taps. Saved input motion layers drive both hands and sleeve contours, and clip filters preserve the held plane and higher-priority reactions. The adapter imports only the named `applyMotionLayers` provider.

Input focus sends `field-focus`; blur sends `field-blur`. The saved Contact attention graph runs independently of typing, so the head glances at the form for two seconds and returns while a key remains held. The host supplies events only; gaze timing and pose amplitudes remain in scene data. The adapter loads the named `ActorBehaviorRuntime` provider alongside motion layers.

The host also supplies bounded `keySoloX/Y` offsets for the most recent physical or virtual key. The saved scene selects these only during the prepared pose; the adapter does not need to inspect animation state or move SVG nodes. Inverse inputs drive the corresponding signed sleeve deformation.

## Contact completion

A successful response slides the form away and moves the existing illustration to the center, with an accessible speech bubble and compose controls. The scene stays mounted so the plane, window and nap sequence continue. Reduced motion skips the layout animation. The hidden form is inert and focus moves to the bubble.

The page keeps a snapshot of the latest successful submission in memory. Review and edit restores it; send another starts blank. Edited submissions are new messages, identified as such in the form. Failure retains the visible draft. Neither control submits automatically. The portable `compose` scene event interrupts acknowledgement or reopens the sleeping character; form completion then supplies the next intent.

`test/portfolio-contact-completion-browser.mjs` checks success/failure, exact draft restoration, latest submission, new blanks, renderer identity, focus and desktop/phone/reduced-motion landscape layouts with intercepted requests.

## Preserve fixes across repositories

Posecraft owns the rig, saved poses, behavior and shared rendering contracts. The [living illustration lessons](https://github.com/jelizarovas/posecraft/blob/codex/npc-cast-handoff/docs/living-illustration-lessons.md) map the visual failures to implementation and tests. This consumer lives in the jelizarovas/resume repository.

Keep the palm behind the Stories cover and only the grip fingers above it. The Home and Contact greeting share an open-hand contour with its hand-local transform and a bent sleeve. Preserve these scene parts when regenerating JSON. Do not repair their geometry with page CSS or DOM z-index.

Keep keyboard hand selection, held-key release, independent focus attention, one-hand typing while carrying the plane, and pointer gusts connected to the public runtime. Field contents stay in the form. Contact success and failure come from the real request result; browser checks intercept that request.

The pinned dependency is vendor/posecraft-runtime-0.1.0-alpha.4.tgz. Commit that exact archive, its package-lock entry, the exported scene JSON and their consumer adapters together so a fresh checkout can reproduce the deployed site. This is an npm-installable local package; it does not claim registry publication. Older local alpha archives are not required by this build.

For a scene-only correction, export in Posecraft, copy the changed JSON, build and inspect the actual portfolio at mobile width in both themes. Verify the live hashed bundle after deployment. Engine changes also require rebuilding and packing the runtime, updating the archive and lockfile, and running the package consumer check. Record the Posecraft source commit and website commit when handing off a release. A successful deployment does not save local source changes to GitHub.

Source checkpoint for this integration: [Posecraft 2abdc74](https://github.com/jelizarovas/posecraft/commit/2abdc748ff324195a018b83a5ee1d120fdf44065). This records the shared engine, Studio, scene factories, fixes and regression guidance behind the committed exports.

Runtime alpha.3 shades the displayed morph contour, fixing dark collapsed-rest finger lighting. The Home and Contact scene exports also shorten and round the wave fingers and preserve hanging sleeve width when tucked. Both day/night poses and complete retraction were reviewed; shared SVG/Canvas occlusion checks pass.

Alpha.3 correction source: [Posecraft cb528f7](https://github.com/jelizarovas/posecraft/commit/cb528f7ed32545d64f8bbb3c88a4eb14329b9eee).

Contact focus uses the focused element rectangle, so Tab and Shift+Tab aim at each field without pointer coordinates. `contact-focus.js` sends bounded `focusX/Y` actor inputs and eases between targets; the saved scene weights them with the independent attention envelope. Large textareas use their first line. Scroll/resize remeasure without restarting the glance, and disposal removes observers/listeners. Alpha.4 adds the shared saved motion-layer weight input. No field text is sent to the animation runtime.

Directional focus source: [Posecraft 2a0ee9f](https://github.com/jelizarovas/posecraft/commit/2a0ee9ffb58ce3fc0ff61172c0dccee351cbfd61). Live Tab, Shift+Tab, click focus, held-key typing, timed return and resize/disposal checks passed.
