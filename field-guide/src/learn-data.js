/* learn-data.js - the words of the "Understanding photography" tab, as data (learn.js renders them).
   chapters: [{id, n, title, short, lede, source:{name, url, what}, sections:[{id, h, take, fig?, body:[html], t7?:[html], try?:{text, link?}}]}]
     body, t7 and try.text are our own trusted HTML, limited to b, i, a, br and small; try.link is "#level-N" on the photo path.
   scenes: [{id, title, when, lens, mode, aperture, shutter, iso, focus, wb, drive, tripod, why, fixFirst, spot?, flash?}], plain text.
     fixFirst completes "If it's too dark, change this first:"; flash is the trigger setup for a flash scene (\n starts a new line).
   reading: [{name, url, what}], the five sites. Chapter 7's source is B&H Explora (BH), which is not in Further reading.
   Every number here comes from docs/learn-research.md (Canon's manual, lens tests, the EV table, the night-sky
   tables) or from learn-calc.js (field of view, handheld limits, depth of field, NPF and 500-rule times). */
(function(){
var AU="https://alphauniverse.com/stories/best-camera-settings-for-epic-landscape-shots/",
    CIC="https://www.cambridgeincolour.com/tutorials/telephoto-lenses.htm",
    MG="https://www.markgaler.com/",
    PP="https://www.photopills.com/articles/milky-way-photography-guide",
    WL="https://www.thewanderinglens.com/",
    BH="https://www.bhphotovideo.com/explora/video/tips-and-solutions/how-to-make-smooth-time-lapses";

window.LEARN={
chapters:[

/* ---------- 1. Exposure ---------- */
{id:"exposure",n:1,title:"Exposure",short:"Light, counted in stops",
 lede:"Three settings decide how bright a photo comes out, and each one also changes how the picture looks. Learn to count light in stops and you can trade one setting for another on purpose.",
 source:{name:"Alpha Universe: best camera settings for epic landscape shots",url:AU,
  what:"real scenes with the settings used and the reason for each. Its numbers come from Sony full-frame cameras; on the T7, diffraction arrives sooner (chapter 3)."},
 sections:[
  {id:"exposure-stops",h:"Light comes in stops",
   take:"A stop is a doubling or a halving of light. Shutter, aperture and ISO are all counted in stops, so you can swap one for another.",
   body:[
    "Photographers count light in <b>stops</b>. One stop more means twice as much light; one stop less means half. It is the common currency of three settings that otherwise have nothing in common: a length of time, the size of a hole and an amount of amplification.",
    "<b>Shutter speed</b> is how long the sensor collects light. Going from 1/125 s to 1/250 s halves the time, so it is one stop less light. Going from 1/60 s to 1/30 s doubles it: one stop more.",
    "<b>Aperture</b> is the opening inside the lens, written as an f-number: the focal length divided by the width of the opening. A 50 mm lens at f/8 has a hole about 6 mm across, so a bigger number means a smaller hole. The full stops run f/4, f/5.6, f/8, f/11, f/16, f/22, and each lets in half the light of the one before.",
    "<b>ISO</b> is how much the camera amplifies what the sensor caught. ISO 200 is one stop brighter than ISO 100, and ISO 400 is two. It adds brightness but not light, which matters in the next section.",
    "The T7 moves in thirds of a stop (a Custom Function, C.Fn-1, switches it to halves). Between f/8 and f/11 you pass f/9 and f/10; between 1/60 s and 1/125 s, 1/80 and 1/100. Three clicks of the dial make one stop."],
   t7:[
    "The <b>Main Dial</b> is the wheel just behind the shutter button. In Av it sets the aperture and in Tv the shutter speed; turning it right gives a bigger f-number or a faster shutter.",
    "In <b>M</b>, the Main Dial sets the shutter speed. Hold the <b>aperture/exposure compensation button</b> (marked Av, top right of the back) and turn the Main Dial to set the aperture.",
    "The <b>ISO button</b> is the top cross key. Pick ISO 100 to 6400 in whole stops, or Auto, and press SET."],
   try:{text:"Set M, f/8 and ISO 100, aim at a bright window and turn the shutter until the exposure marker sits in the centre. Now turn the shutter three clicks slower and the aperture three clicks smaller. The marker is back in the centre: one stop gained, one stop spent, the same exposure.",link:"#level-1"}},

  {id:"exposure-trade",h:"Each setting changes more than brightness",fig:"expo",
   take:"The same brightness can look very different: the shutter decides motion, the aperture decides depth and ISO decides grain.",
   body:[
    "Move the diagram's controls: change one setting by a stop, then another back by a stop. The brightness holds while the picture changes. That is the real decision in every exposure: settle the brightness, then spend it on the look you want.",
    "A <b>slower shutter</b> lets anything that moves smear: water goes smooth, cars turn into streaks, and your own unsteady hands blur the whole frame. A <b>faster shutter</b> freezes all of it.",
    "A <b>wider aperture</b> (a smaller f-number) gives a shallower zone of sharpness, so whatever is behind your subject goes soft. A <b>smaller aperture</b> (a bigger f-number) keeps near and far sharp, until diffraction starts to soften the whole frame (chapter 3).",
    "<b>Higher ISO</b> doesn't catch more light. It brightens a picture made from less light, and less light means more visible grain, which photographers call <b>noise</b>. That is why ISO goes up last: keep ISO 100 whenever the camera is steady, and raise it only when the shutter and the aperture have nothing left to give.",
    "How much noise is too much depends on how large you will show the photo. The T7 runs to ISO 6400 in whole stops, plus an expanded <b>H</b> (equivalent to ISO 12800) if you switch it on. Rather than trust anyone's number, find your own limit with the exercise below."],
   t7:[
    "Turn on <b>H</b> in the Custom Functions menu: C.Fn-2 [ISO expansion]. While Highlight tone priority (C.Fn-6) is on, ISO 100 and H are not available."],
   try:{text:"Find your ISO limit. After dark, with the camera on something steady, shoot one scene at ISO 400, then 800, and so on up to 6400, making the shutter a stop faster each time so the brightness stays the same. Zoom each frame to 100% on the screen and note the highest ISO you would still print.",link:"#level-1"}},

  {id:"exposure-meter",h:"The meter guesses; the histogram tells",
   take:"The meter assumes every scene is a middle tone. The histogram shows what you actually recorded.",
   body:[
    "The camera's meter measures the light coming back from the scene and picks settings that would render it as a middle tone, neither dark nor bright. On an ordinary street that works. Aim it at a white wall or a bright sky and it darkens them toward grey; aim it at a night street and it brightens that toward grey too.",
    "So treat the meter's answer as a first guess. In P, Tv and Av you correct it with <b>exposure compensation</b>: plus to keep a white building white, minus to keep a night street dark around its bright lights.",
    "The <b>histogram</b> is a graph of every tone in the frame, darks on the left and brights on the right. A pile pressed against the right wall is detail turned to pure white, and no editing brings it back. Keep anything important off that wall; the dark side has more room to recover.",
    "Why not judge by the back screen? Its brightness misleads: in sun the picture looks too dark, and at night it looks brighter than the file is. The histogram and the blinking <b>highlight alert</b> don't change with the light around you.",
    "In M there is no exposure compensation. You read the exposure level marker instead and move the shutter, aperture or ISO yourself until it sits where you want it."],
   t7:[
    "Exposure compensation (P, Tv, Av): hold the <b>Av button</b> and turn the Main Dial. It goes to ±5 stops in thirds, though the viewfinder scale shows only ±2. It stays set after power-off, so return it to 0 when you finish.",
    "Histogram and highlight alert: in playback, press the <b>Display button</b> until the shooting-information screen appears. Blown areas blink there. Playback menu 2, [Histogram disp], switches between Brightness and RGB.",
    "In M, the exposure level marker shows ±2 stops in the viewfinder and ±3 on the screen."],
   try:{text:"Pick one street scene with a bright sky and a shaded sidewalk. Shoot it at exposure compensation −1, 0 and +1, and read each histogram before you move on. Which frame keeps the sky off the right wall without losing the sidewalk?",link:"#level-1"}},

  {id:"exposure-raw",h:"RAW and bracketing: room to fix it later",
   take:"A RAW file keeps what the sensor saw. When a scene is brighter and darker than one frame can hold, bracket it.",
   body:[
    "A JPEG is a finished picture: the camera has already chosen its white balance, contrast and colour, and thrown the leftover data away. A <b>RAW</b> file keeps the sensor's data, so at your desk you can still change the white balance, pull back bright areas and open up shadows much further before the picture falls apart.",
    "RAW has one hard limit. A highlight that hit the right wall of the histogram is gone in the RAW file too. So expose for the bright parts you care about, and let the RAW file carry the shadows.",
    "Some scenes hold more range than any single frame: a sunrise sky over dark land, a lit window in a dim room. <b>Bracketing</b> shoots the same frame darker and brighter, and later you merge them into one (photo path, Level 5).",
    "The T7's auto exposure bracketing (<b>AEB</b>) takes three frames, standard, then darker, then brighter, up to ±2 stops apart. It doesn't work with flash or in Bulb, and it switches off when you turn the camera off."],
   t7:[
    "RAW: Shooting menu 1, [Image quality], then RAW, or RAW plus a Large/Fine JPEG for quick sharing.",
    "AEB: Shooting menu 2, [Expo.comp./AEB]. Turn the Main Dial to widen the spread; the left and right keys move its centre.",
    "Firing the bracket: in single shooting press three times; in continuous, press once and hold; with the 2-second or 10-second timer, all three fire after the delay."],
   try:{text:"Find a view where the sky is much brighter than the ground. Set AEB to ±2 and fire it with the 2-second timer, the camera braced on something solid. Compare the three histograms: which frame holds the sky, and which the ground?",link:"#level-4"}},

  {id:"exposure-wb",h:"White balance: what counts as white",
   take:"All light has a colour. White balance tells the camera which colour to treat as neutral.",
   body:[
    "Noon sun, open shade, a sunset and a street lamp each light the world a different colour. Your eyes adjust, so a white shirt looks white under all of them. The camera has to be told; white balance is the colour correction it applies.",
    "<b>Auto</b> tries to make every scene neutral. At noon that is fine. At blue hour or sunset it can strip out the very colour you went for. The T7 has two Autos: <b>Ambience priority</b> keeps more of the warm cast of tungsten lamps, and <b>White priority</b> removes more of it.",
    "A fixed preset keeps the light's real colour. <b>Daylight</b> is the honest choice outdoors: blue hour stays blue and the last sun stays gold.",
    "In a RAW file, white balance is only a note attached to the data, so you can change it later with no loss. Set Daylight anyway, so the back screen shows roughly what you will get."],
   t7:[
    "The <b>WB button</b> is the bottom cross key. Choose with the left and right keys or the Main Dial, then press SET. Several presets show their approximate colour temperature in kelvin, but there is no way to type in a kelvin number.",
    "Shift or bracket the colour in Shooting menu 2, [WB Shift/Bkt.]: up to nine levels toward blue, amber, magenta or green.",
    "Custom white balance: photograph something white in the light you are in, then pick that frame in Shooting menu 2, [Custom White Balance]."]},

  {id:"exposure-examples",h:"Five Atlanta scenes, worked through",
   take:"Start from the light, choose the one setting the scene depends on, then let the other two follow.",
   body:[
    "Scene brightness has a number too: the <b>exposure value</b>, or EV. A published table rates typical scenes at ISO 100, each step up being twice the light: hazy sun about EV 14, just before sunset 12 to 14, just after sunset 9 to 11, night street scenes 7 to 8, night traffic 5. Know the EV and two settings, and the third follows.",
    "<b>Golden hour, Piedmont Park, Midtown behind.</b> EV 14; the 28–105 at about 50 mm, handheld. Depth matters, so f/8 first. At ISO 100 that needs 1/250 s, comfortably faster than the 1/80 s your hands need at 50 mm. With the sun to the side the scene is about a stop darker; behind the subject, about two.",
    "<b>Blue hour, Jackson Street Bridge.</b> EV 10; the 18–55 at about 35 mm, braced or on a tripod, with the 2-second timer. f/8 for a sharp skyline and ISO 100 for clean shadows leave the shutter to do the work: 1/15 s. Nothing in a skyline moves, so the slow shutter costs nothing on a rest.",
    "<b>Light trails, same bridge, later.</b> EV 5. f/11 and ISO 100 give 4 s. Here the shutter is the point, since a longer exposure draws longer trails, so as the light fades keep f/11 and let the time grow.",
    "<b>Telephoto sunset, Kennesaw Mountain.</b> EV 13; the 75–300 at 300 mm, handheld. Shake rules here: the handheld limit at 300 mm is 1/500 s. The lens opens only to f/5.6 at 300 mm and f/8 gives better corners, so ISO 400 makes up the difference: f/8, 1/500 s, ISO 400.",
    "<b>Night street, BeltLine Eastside Trail.</b> EV 7; the 18–55 at 18 mm, handheld. The lens is wide open at f/3.5, and the shutter shouldn't go below the 1/30 s limit at 18 mm, so ISO is what's left: ISO 400 gives 1/40 s. No need to jump straight to ISO 1600.",
    "<b>Why golden hour and blue hour?</b> Low sun comes in from the side, so every bump casts a shadow and surfaces show texture. Just after sunset the sky dims toward the brightness of the city's lights, so both hold detail in one frame. The table drops one to three stops from sunset into that window, which is why it pays to be set up before it starts."],
   try:{text:"At the next sunset, set one composition and shoot it every 10 minutes into blue hour without moving the camera, at f/8 and ISO 100. Write down the shutter speed each time: you are watching the EV fall.",link:"#level-3"}}]},

/* ---------- 2. Lenses and perspective ---------- */
{id:"lenses",n:2,title:"Lenses and perspective",short:"Where you stand",
 lede:"Focal length decides how much of the scene you take in. Where you stand decides how near and far things relate. Mixing those two up is the most common lens mistake.",
 source:{name:"Cambridge in Colour: using telephoto lenses",url:CIC,
  what:"why perspective comes from where you stand, and what a long lens really does to angle of view and compression."},
 sections:[
  {id:"lenses-focal",h:"Focal length is angle of view",fig:"fov",
   take:"A longer focal length takes in a narrower slice of the scene. Seen from one spot, that is all it changes.",
   body:[
    "Focal length, in millimetres, sets the <b>angle of view</b>: how wide a slice of the world lands on the sensor. On the T7, 18 mm takes in about 64° across the frame, 55 mm about 23° and 300 mm only about 4°. Pick a focal length in the diagram and watch the cone.",
    "Your three zooms overlap: the 18–55 runs from wide to normal, the 28–105 from normal to short telephoto, and the 75–300 covers the long end. Together they reach from 18 mm to 300 mm.",
    "The widest aperture shrinks as you zoom in. The 18–55 opens to f/3.5 only up to 23 mm and to f/5.6 from 47 mm; the 75–300 is f/4 at the short end and f/5.6 from 240 mm; the 28–105 is f/3.5 at 28 mm and f/4.5 at 105 mm. Zooming in can quietly cost up to 1⅓ stops of light, which matters after dark."]},

  {id:"lenses-crop",h:"The 1.6× crop",
   take:"The T7's sensor is smaller than full frame, so every lens frames as if it were 1.6 times longer.",
   body:[
    "The T7's sensor measures 22.3 × 14.9 mm. A full-frame sensor, the size of a classic film frame, is about 1.6 times as wide. Put the same lens on both, and the T7 records only the middle of the picture the full-frame camera would.",
    "So on the T7, 18 mm frames like about 29 mm on full frame, 55 mm like 88 mm and 300 mm like 480 mm. The lens hasn't changed; the smaller sensor just crops tighter. That is the \"equivalent\" focal length you see in articles written for full-frame cameras.",
    "Going the other way, divide a full-frame suggestion by 1.6 to get the T7 setting that frames the same: 28 mm becomes about 18 mm, and 50 mm about 31 mm.",
    "The crop turns up three more times in this guide. It enlarges shake, so the handheld rule multiplies by 1.6 (chapter 4). It enlarges the stars' drift, so the 500 rule divides by it (chapter 5). And 24 megapixels on a small sensor means small pixels, 3.72 µm across, which meet diffraction sooner (chapter 3)."]},

  {id:"lenses-perspective",h:"Perspective comes from where you stand",fig:"stand",
   take:"Zooming only crops. To change how near and far things relate, you have to move.",
   body:[
    "Stand still and zoom from 18 mm to 105 mm: the picture is just the middle of the wide frame, enlarged. The lamp post and the towers keep exactly the same relationship. Now walk back while zooming in, so the post stays the same size: the skyline grows behind it. Try both modes in the diagram.",
    "The reason is plain geometry. How big a thing looks depends on how far it is from you. Near the post, it is a few metres away and the skyline a couple of kilometres, so the post towers over the city. Walk far back and the gap between them is small next to your distance from either, so they come out much closer in size.",
    "That flattening is what people call <b>compression</b>. The long lens doesn't make it; standing far away does. The long lens only lets you fill the frame with the small piece of view that distance gives you.",
    "So walk to change the relationship, and zoom to change the framing. Decide first how big the foreground should be against the background, find the spot that gives you that, then zoom to crop."],
   try:{text:"Pick a lamp post or a tree with buildings behind it. Shoot it at 18 mm from a few steps away. Then walk back and zoom until the post is the same height in the frame, and shoot again from three distances. Compare how big the buildings have grown.",link:"#level-2"}},

  {id:"lenses-tele",h:"Why the 75–300 stacks the skyline",
   take:"From far away, towers blocks apart sit at almost the same distance from you, so a long lens shows them stacked at almost the same size.",
   body:[
    "From a bridge or a hilltop well away from downtown, the towers are almost the same distance from you, so they come out at almost the same scale. At 300 mm you crop a slice of that view about 4° wide, and the towers overlap and stack.",
    "The price of that reach is shake. The lens magnifies every tremor as much as it magnifies the towers: the handheld limit at 300 mm is about 1/500 s, and the 75–300 has no stabilizer.",
    "300 mm is also this lens's weakest setting. Tests found it soft wide open at every focal length, better as you stop down (choose a bigger f-number), and disappointing at 300 mm. It opens only to f/5.6 there, and f/8 helps the corners. When the framing allows, back off a little from 300 mm.",
    "Close up, the 75–300 focuses down to 1.5 m. At 300 mm that fills the frame with a patch only about 9 cm wide: one leaf, one flower, one sign."]},

  {id:"lenses-wide",h:"The wide end: big foregrounds, leaning buildings",
   take:"At 18 mm, whatever is close to you looms large. Use that on purpose, and keep the camera level.",
   body:[
    "At 18 mm the frame takes in about 64°, so anything close to the lens comes out big. Get within a metre or two of a rock, a railing or a puddle and it becomes the subject, with the scene spread out behind it. Stand back from everything, and the frame fills with small, far-off things and empty sky.",
    "Tilt the camera up at a tall building and its sides converge toward the top, as if it were falling backwards. Keep the back of the camera vertical and the lines stay parallel; step back, or go wider and crop the empty ground later.",
    "The 18–55 is sharpest in the middle of the frame. At 18 mm and f/3.5 its corners are weak, and testers found it needs about f/8 before the whole frame looks good. It focuses as close as 0.25 m, so you can get very near a foreground."],
   t7:[
    "Grid lines for level horizons and straight walls: Shooting menu 4 (the Live View settings), [Grid display], then Grid 1 or Grid 2. The grid shows in Live View."],
   try:{text:"On the BeltLine or any path with a railing, shoot the same view at 18 mm from knee height with the railing close to the lens, then standing up at 35 mm. Which one pulls you into the picture?",link:"#level-2"}}]},

/* ---------- 3. Focus and depth ---------- */
{id:"focus",n:3,title:"Focus and depth",short:"What stays sharp",
 lede:"Only one distance is ever exactly in focus. How far the sharpness spreads in front of it and behind depends on the aperture, the focal length and how far away you focus.",
 source:{name:"Mark Galer",url:MG,
  what:"free posts and videos on lenses, sensors and focus settings. They are written for Sony cameras, but the thinking about where to put the focus and which mode to use carries over."},
 sections:[
  {id:"focus-aperture",h:"Aperture is depth",
   take:"A smaller opening keeps more of the scene sharp. Around f/8 is the best all-round stop on your lenses.",
   body:[
    "A point that isn't at the focus distance lands on the sensor as a small disc instead of a dot. A smaller aperture narrows the cone of light, so those discs shrink and more of the scene looks sharp. That band of acceptable sharpness is the <b>depth of field</b>.",
    "So aperture is your depth control: f/3.5 to f/5.6 when you want one thing to stand out from a soft background, f/8 for most landscapes and city views, and smaller only when you need the extra depth.",
    "Each lens also has apertures where it is simply sharper. Tests put the 18–55 at its best around f/5.6 to f/8, with f/8 needed for the corners at 18 mm. The 28–105 was found very sharp from f/7.1. The 75–300 is soft <b>wide open</b> (at its widest aperture) and improves as you stop down, but stays soft at 300 mm whatever you do."],
   t7:[
    "Depth-of-field preview: set C.Fn-9 [Assign SET button] to 4. Then press SET while looking through the viewfinder to see the depth at your chosen aperture (the view darkens as the lens closes down).",
    "In Av, the Main Dial changes only the aperture; the camera keeps the brightness by moving the shutter speed."],
   try:{text:"Find a subject 1 to 2 m away with trees behind it. In Av at 18 mm, shoot at f/4, f/8 and f/16, then zoom each frame to 100%. Where does the foreground turn sharp, and where does the whole frame start to soften?",link:"#level-1"}},

  {id:"focus-dof",h:"How deep is the sharp zone?",fig:"dofcalc",
   take:"Depth of field grows with a smaller aperture, a shorter focal length and a farther focus distance.",
   body:[
    "The calculator uses the standard depth-of-field formula with a 0.019 mm <b>circle of confusion</b>: the largest blur disc on the T7's sensor that still looks like a point in a normal-size print. Choose a lens, a focal length, an aperture and a focus distance, and the gold band shows what will look sharp.",
    "Distance and focal length matter most. At 55 mm and f/5.6 focused at 3 m, the sharp zone runs only from about 2.7 to 3.4 m. At 18 mm and f/8 focused at the same 3 m, it runs from about 1.25 m to infinity.",
    "That is why a portrait at the long end of the 28–105 gets a soft background almost for free: at 105 mm and f/4.5, focused at 2 m, the zone is only about 6 cm deep. Focus on the nearer eye, because the other may already be outside it.",
    "At 300 mm the zone is thin even far away: focused at 10 m at f/5.6, it is about 23 cm deep. With the telephoto, where you put the focus matters more than which aperture you pick.",
    "Each lens has a closest focus, and the calculator starts there: 0.25 m for the 18–55, 0.5 m for the 28–105 and 1.5 m for the 75–300."]},

  {id:"focus-hyperfocal",h:"Hyperfocal distance: sharp to infinity",
   take:"Focus at the hyperfocal distance and everything from half that distance to infinity is sharp.",
   body:[
    "For any lens and aperture there is one focus distance, the <b>hyperfocal distance</b>, where the far edge of the sharp zone just reaches infinity. Focus there and the zone runs from half that distance all the way out. It is the most depth that setting can give.",
    "It is most useful at the wide end. At 18 mm and f/8 it is about 2.1 m, so everything from about 1.1 m to the horizon is sharp. At f/11 it is about 1.6 m, sharp from about 0.8 m. At 55 mm and f/8 it jumps to about 20 m, so at longer focal lengths you are better off focusing on what matters.",
    "Focusing farther than it wastes depth: aim at the horizon and you keep infinity but lose the near half. Focusing closer loses infinity. When unsure, err a little farther: at 18 mm and f/8, focusing at 2.5 m instead of 2.1 m still keeps everything from about 1.2 m out.",
    "To use it, focus on something at about the right distance (in Live View, or with the AF point on it), then switch the lens to MF so nothing refocuses when you recompose."],
   t7:[
    "The <b>AF/MF switch</b> is on the lens. Set MF after focusing and the camera won't refocus when you press the shutter."],
   try:{text:"In the calculator, set the 18–55 at 18 mm and f/8 and read the hyperfocal distance. Outside, focus on something about 2.5 m away and switch to MF. Shoot a scene with a near rock or bench, then check both the foreground and the far edge at 100%.",link:"#level-1"}},

  {id:"focus-diffraction",h:"Diffraction: why f/22 is softer",
   take:"Squeezing light through a tiny opening spreads it out. On the T7's small pixels, diffraction starts to cost fine detail around f/5.5–f/8, is plain at 100% by f/11, and still looks fine on a phone or in a normal print.",
   body:[
    "Light spreads as it passes the edge of the aperture, so even perfect focus makes a small blurred spot rather than a point. The spot is about 2.44 × the wavelength of the light × the f-number across, so it grows as the opening shrinks.",
    "The T7's pixels are 3.72 µm wide. For green light the spot is about 2.9 pixels across at f/8, 4 at f/11, about 6 at f/16 and about 8 at f/22. A common rule of thumb says the blur becomes visible near 2 pixels (about f/5.5 here) and limits fine detail near 3 pixels (about f/8.3).",
    "Limited doesn't mean ruined. By that pixel arithmetic, f/8 costs a little fine contrast at 100%. From f/11 the softening is plain at 100% but still fine on a phone or in a normal print. At f/16 and f/22 you can see it at ordinary viewing size.",
    "Advice written for full-frame cameras often starts at f/8 to f/11. On the T7's smaller pixels, make f/8 home, use f/11 when you need the depth, and go to f/16 or smaller only when you need the depth or a long shutter more than the last bit of sharpness."]},

  {id:"focus-af",h:"Autofocus on purpose",
   take:"The camera can't know what you want sharp. Choose the AF point and the AF mode yourself.",
   body:[
    "Left to choose its own AF point, the T7 picks from all nine, and it may pick a branch in front of your subject or the brightest edge in the frame. Choosing the point yourself takes that guess away.",
    "Use the <b>centre point</b> when it matters. It is the most sensitive of the nine: a cross-type point, which reads detail in both directions. Put it on the subject, half-press to focus, keep holding the half-press, recompose and shoot.",
    "The AF mode decides what happens next. <b>One-Shot</b> focuses once and locks, for anything still. <b>AI Servo</b> keeps refocusing while you hold the half-press, for things that move toward or away from you. <b>AI Focus</b> starts as One-Shot and switches to AI Servo if a still subject starts to move.",
    "Autofocus needs contrast to lock on, so it fails on small points of light such as stars. In the dark, use Live View, magnify 10× and turn the focus ring by hand (chapter 5)."],
   t7:[
    "AF mode: with the lens switch on AF, press the <b>AF operation button</b> (the right cross key) and pick One-Shot, AI Focus or AI Servo.",
    "AF point: press the <b>AF point selection button</b> (top right of the back), then use the cross keys or the Main Dial. SET toggles between the centre point and automatic selection.",
    "Live View focus: press the <b>Live View button</b>, move the frame with the cross keys, and press the <b>Magnify button</b> (the same top-right button) for 5×, then 10×."],
   try:{text:"Stand a friend in front of a busy background. Shoot once with automatic AF point selection, and once with the centre point on the nearer eye, focusing and then recomposing. Which frame put the focus where you wanted it?",link:"#level-1"}}]},

/* ---------- 4. Sharpness and motion ---------- */
{id:"motion",n:4,title:"Sharpness and motion",short:"Shake, freeze or blur",
 lede:"Blur has two sources: your hands moving the camera, and the scene moving in front of it. The shutter speed controls both, and a tripod removes one of them.",
 source:{name:"Cambridge in Colour: using telephoto lenses",url:CIC,
  what:"its section on camera shake, and why a longer focal length needs a faster shutter."},
 sections:[
  {id:"motion-handheld",h:"Your handheld limit",fig:"handheld",
   take:"Handheld, keep the shutter at 1 ÷ (1.6 × focal length) or faster: 1/30 s at 18 mm, 1/500 s at 300 mm.",
   body:[
    "Nobody holds a camera perfectly still. The tremor is the same whatever lens you use, but a longer focal length magnifies it along with everything else, so the blur it causes grows with the focal length. The old rule of thumb is a shutter no slower than 1 ÷ focal length.",
    "On the T7, multiply by 1.6 first, because the crop enlarges the picture, shake included. That gives 1/30 s at 18 mm, 1/100 s at 55 mm, 1/200 s at 105 mm and 1/500 s at 300 mm, each rounded to the camera's next faster speed.",
    "The rule is a starting point for a normal-size view. Zoomed to 100% on a big screen, small shake shows sooner. The diagram shows the same detail at speeds around your limit, from sharp to visibly shaken.",
    "Your own hands set the real number. Brace your elbows against your body, breathe out, press gently, and test it: the exercise below finds it in ten minutes."],
   try:{text:"After dark, shoot a lit sign handheld at 1/60, 1/30, 1/15 and 1/8 s, three frames at each. Zoom each frame to 100%. The slowest speed where most frames are sharp is your real limit at that focal length.",link:"#level-1"}},

  {id:"motion-is",h:"What the stabilizer buys",
   take:"Canon rates the 18–55's stabilizer at 4 stops; an independent test measured about 1⅓. Plan on about 1⅓.",
   body:[
    "The 18–55 IS II has an <b>image stabilizer</b> (IS): a lens element that shifts to cancel small movements of your hands. It lets you hold a slower shutter than the rule of thumb, but only against your own shake. A walking person or a passing car blurs just the same.",
    "Canon rates it at 4 stops under the industry's standard test. Lenstip, an independent lens-testing site, measured about 1⅓ stops. This guide plans on the measured figure: at 55 mm, about 1/40 s instead of 1/100 s. Canon's rating would allow 1/6 s; treat that as the lucky case, not the plan.",
    "At 18 mm the measured figure takes you from 1/30 s to about 1/13 s. Test it at your own slowest speeds before you rely on it.",
    "The 28–105 and the 75–300 have no stabilizer. With them the rule of thumb is your limit, and anything slower needs a tripod or a solid rest."]},

  {id:"motion-tripod",h:"When you need a tripod, and what to do without one",
   take:"Once the shutter speed you need is slower than your handheld limit, the camera has to rest on something.",
   body:[
    "Compare the shutter speed the light needs with your handheld limit (with the stabilizer's measured help on the 18–55). Faster, and you can handhold it. Slower, and the camera needs a rest. Light trails, silky water, blue hour at ISO 100 and every night sky fall on the slow side of that line.",
    "No tripod yet? A railing, a wall, a bench or a bag of rice works if the camera can sit still on it. Fire the shutter with the <b>2-second timer</b>, so the shake from your finger dies away before the exposure starts.",
    "The mirror is one more source of shake: it flips up just before each exposure, and the T7 has no mirror lockup setting. The 2-second timer helps here too. In Live View the mirror is already up, so it stands to reason that shooting from Live View avoids the flip. Canon doesn't present it as a fix, but it costs nothing to try.",
    "On any rest, focus first, then switch the lens to MF so the camera doesn't hunt for focus when you press."],
   t7:[
    "Self-timer: press the <b>Drive button</b> (the left cross key) and choose the 2-second or 10-second timer. A lamp, beeps and a countdown show it working.",
    "Remote: the RS-60E3 cable switch plugs into the camera's remote terminal and works like the shutter button. The RC-6, RC-1 and RC-5 infrared remotes can't be used with the T7."],
   try:{text:"With no tripod, set the 2-second timer and brace the camera on a railing at dusk. Shoot the same view at 1/15, 1/4 and 1 s, then zoom in. How slow can you go on that rest?",link:"#level-4"}},

  {id:"motion-blur",h:"Freeze it or let it flow",fig:"motion",
   take:"A moving thing records as far as it travels while the shutter is open. Pick the speed for the look you want.",
   body:[
    "Anything that moves during the exposure smears by however far it travels while the shutter is open. Fast shutters stop it; slow ones turn it into a streak or a soft blur. Step the diagram from 1/1000 s to 15 s and watch the water and the road change.",
    "<b>Water.</b> A fast shutter freezes splashes into drops. In the diagram, falling water starts to draw lines at 1/4 s and turns silky by 2 s, while the rocks around it stay sharp because they don't move.",
    "<b>Traffic.</b> At night the cars are dim but their lamps are bright, and each lamp draws a line across the frame. Because a lamp passes any one spot only briefly, the trail's brightness is set by the aperture and ISO. The shutter sets how long the trails are and how bright the background gets.",
    "<b>Clouds</b> move slowly, so they need exposures of many seconds. In daylight that takes an ND filter (neutral density: grey glass that cuts the light); near dusk the light itself may be dim enough.",
    "When the light is too bright for the slow shutter you want, the only way out is a smaller aperture and ISO 100. On the T7 that runs into diffraction past f/11, so wait for dimmer light rather than going to f/22."],
   t7:[
    "Tv mode lets you pick the shutter while the camera sets the aperture: Mode Dial to Tv, then turn the Main Dial (right is faster)."],
   try:{text:"At dusk, at a fountain or a creek, shoot the same frame at 1/500, 1/30, 1/4 and 1 s, on a rest. Line them up and pick the one that looks the way the water felt.",link:"#level-4"}},

  {id:"motion-long",h:"Past 30 seconds: Bulb",
   take:"The T7's longest set speed is 30 s. Beyond that, Bulb keeps the shutter open as long as you hold it.",
   body:[
    "The T7's shutter runs from 1/4000 s to 30 s. Past 30 s there is <b>Bulb</b>: the shutter stays open for as long as the button is held, and the screen counts the seconds.",
    "Holding the button with a finger shakes the camera, so Bulb really wants a cable remote: Canon's RS-60E3, which plugs into the camera's remote terminal.",
    "Long exposures collect speckles of noise as well as light. With <b>long exposure noise reduction</b> on, the camera may spend as long again cleaning the frame, so a 2-minute exposure can tie it up for about 4 minutes, and you can't shoot meanwhile. Try one frame with it on and one with it off to see whether you need it.",
    "A few other things change in Bulb: auto bracketing is off, the Live View histogram is greyed out, and Auto ISO fixes itself at ISO 800. Light can also leak in through the viewfinder eyepiece, so cover it when you aren't looking through it."],
   t7:[
    "Bulb: Mode Dial to M, then turn the Main Dial left past 30\" until BULB appears.",
    "Long exposure noise reduction: Custom Functions, C.Fn-4: 0 Off, 1 Auto, 2 On. It works on exposures of 1 s or longer. At ISO 1600 and above, On can leave more noise than Off or Auto."],
   try:{text:"At night, shoot one 30-second frame of a lit building with long exposure noise reduction on and one with it off. Zoom both to 100% in the dark areas. Was the extra wait worth it?",link:"#level-4"}}]},

/* ---------- 5. Night sky ---------- */
{id:"night",n:5,title:"Night sky",short:"The Milky Way from Georgia",
 lede:"The bright core of the Milky Way sits low in the south from Atlanta, and only for part of the year. Most of a good night-sky photo is choosing the night and the place; the settings are the easy part.",
 source:{name:"PhotoPills: Milky Way photography guide",url:PP,
  what:"planning the Milky Way: the season, the moon, where the core sits, and how to expose and focus. PhotoPills also makes the planning app."},
 sections:[
  {id:"night-when",h:"When the core is up",fig:"skycal",
   take:"The core needs the right season, full darkness and a moon that is down or thin. Late November is out of season; the first window is around February, before dawn.",
   body:[
    "The brightest part of the Milky Way, its <b>core</b>, lies toward the constellation Sagittarius, far to the south. From Atlanta it never climbs more than about 27° above the southern horizon, so a clear, low view to the south matters more than anything else.",
    "It also has to be up while the sky is fully dark, with the sun at least 18° below the horizon (<b>astronomical darkness</b>). The calendar counts the time when the core is more than 10° up in that darkness, and picks each month's best night: the one with the most of those minutes while the moon is down or less than a quarter lit.",
    "<b>November to January is out of season.</b> In November and December the core is up only in daylight, and in January only in twilight. The first window comes back around <b>February</b>, and only briefly, just before dawn. March and April are pre-dawn shoots; by May it is after midnight; June to August it is up from late evening, with June's window the longest at about 6 hours. September and October are short evening shoots, and then it is gone until February.",
    "The moon is the other half. A bright moon lights the whole sky and washes the core out, so choose a night when the moon is below the horizon during your window, or only a thin crescent. The calendar does that sum for you."]},

  {id:"night-where",h:"Where you can be after dark",
   take:"Georgia's state parks lock their gates at 10 p.m. To shoot the core in one, book a campsite.",
   body:[
    "<b>Check access first.</b> Georgia state parks are open 7 a.m. to 10 p.m. The gates lock at 10, and only guests registered for an overnight site may be in the park after closing. Most of the core's windows run past 10 p.m. or start before dawn, so in practice a state-park Milky Way means a booked campsite or cottage.",
    "Two well-known places are closed at night. The Forest Service's <b>Brasstown Bald</b> is open 10 a.m. to 5 p.m. The <b>Chattahoochee River National Recreation Area</b>, including Vickery Creek in Roswell, is closed from 30 minutes after sunset to 30 minutes before sunrise.",
    "<b>Parks to camp and shoot</b>, by drive time from downtown without traffic: Hard Labor Creek, about 1 hour and the nearest, where Georgia State University's observatory in the park holds free public nights from March to October (check its page). Vogel and Fort Mountain, about 2 hours. Black Rock Mountain, the highest state park at 3,640 ft, and Moccasin Creek, both about 2 hours 25 minutes.",
    "<b>How dark?</b> One stargazing directory rates Fort Mountain and Moccasin Creek at Bortle 4 (the Bortle scale rates how dark a sky is; lower is darker). For a truly dark sky, Stephen C. Foster State Park in Fargo is a certified International Dark Sky Park, rated Bortle 2. It is about 280 miles away, a weekend trip, and its gate also locks at 10 p.m.: camp there too.",
    "<b>Mind the glow.</b> Atlanta lies south of the north Georgia parks, roughly toward the core, so the city's light dome sits in the same part of the sky. From Hard Labor Creek, east of the city, Atlanta lies to the west instead, away from the southern sky."]},

  {id:"night-settings",h:"Settings for the Milky Way on your lenses",
   take:"The 18–55 at 18 mm and f/3.5 is your night-sky lens. Set the shutter by the NPF rule, then raise ISO until the histogram is happy.",
   body:[
    "At night every bit of light counts, and the aperture is where you get it. The 18–55 opens to f/3.5 from 18 to 23 mm, the widest any of your lenses offers at a wide angle. The 28–105 is f/3.5 at 28 mm, a narrower view, and the 75–300 starts at f/4 and 75 mm, far too long for most of the sky.",
    "The shutter is capped by the stars themselves, which drift as the Earth turns (more below). At 18 mm and f/3.5 the NPF rule allows about 13 s; at 28 mm and f/3.5, about 8 s.",
    "With the aperture and shutter pinned by those limits, ISO is the only setting left. Raise it until the histogram's main hump sits clear of the left wall. ISO 6400 is the T7's top whole-stop setting; H (equivalent to ISO 12800) is an expanded setting, and noisier.",
    "Shoot RAW and set the white balance later, because a night sky is hard to judge on the screen. Use M, so nothing changes between frames, plus the 2-second timer and a tripod."],
   t7:[
    "M mode: the Main Dial to 13\" for 13 s; hold the Av button and turn the Main Dial for f/3.5.",
    "ISO: the top cross key. H appears only after C.Fn-2 [ISO expansion] is set to On.",
    "Long exposure noise reduction (C.Fn-4) can double each frame's wait. Auto is a fair start; turn it off when you want frames back to back."]},

  {id:"night-focus",h:"Focusing on stars",
   take:"Autofocus can't lock on stars. Focus by hand in Live View, magnified 10× on the brightest star.",
   body:[
    "Autofocus works by finding contrast, and a star is a tiny point on black, the kind of subject Canon's manual lists as hard to focus on. So focus by hand, and let Live View magnify the star for you.",
    "Pick the brightest star or a planet. Turn the focus ring slowly until it is the smallest, sharpest point you can get; go past it and come back to be sure. Then leave the ring alone. A strip of tape over it stops a nudge in the dark.",
    "Live View brightens the screen at night, so the view looks lighter than the picture will be. While long exposure noise reduction runs, the screen shows BUSY and Live View goes away for a while; that is normal.",
    "Check the first frame at 100%. Stars that are soft blobs mean the focus is off; stars that are short lines mean the shutter was too long."],
   t7:[
    "Set the lens switch to <b>MF</b>.",
    "Press the <b>Live View button</b>, move the frame onto the star with the cross keys, then press the <b>Magnify button</b> twice for 10×."]},

  {id:"night-trails",h:"How long before the stars trail",fig:"startrail",
   take:"On the T7's 24 MP sensor, the NPF rule is the better guide: about 13 s at 18 mm and f/3.5.",
   body:[
    "The Earth turns, so the stars drift across the frame during an exposure. Leave the shutter open too long and they record as short lines instead of points. A longer focal length magnifies that drift, so it needs a shorter time.",
    "The old <b>500 rule</b> says 500 ÷ (focal length × crop): about 17 s at 18 mm. It ignores pixel size, so on a sensor with pixels as small as the T7's it lets the stars trail visibly once you zoom in.",
    "The <b>NPF rule</b> brings in the aperture and the pixel size: (35 × f-number + 30 × pixel width in µm) ÷ focal length. With the T7's 3.72 µm pixels, 18 mm at f/3.5 gives 13 s, 28 mm at f/3.5 about 8.4 s, and 75 mm at f/4 about 3.4 s.",
    "Here the 500 rule gives about 1.3 times the NPF time. Stay at or under the NPF number and the stars stay round, even at 100%. The diagram shows both limits against the shutter you pick."]},

  {id:"night-plan",h:"Plan the night",
   take:"Pick the date, then the place, then check the weather, and arrive in daylight.",
   body:[
    "<b>Date:</b> a night in season with the moon down, from the calendar above. <b>Place:</b> a booked campsite with a clear, low view to the south. <b>Weather:</b> a clear forecast for that night; one bank of cloud in the south ends the shoot.",
    "<b>Arrive in daylight.</b> Find your spot, which way is south and anything in the foreground worth including while you can still see. In the dark, a known spot and a tripod already set up make the most of a short window.",
    "PhotoPills, the app from the guide in Further reading, can show where the core will stand over a chosen spot at any hour. Check it against the calendar here."],
   try:{text:"Rehearse before February. After dark in a yard or a park, set M, the 18–55 at 18 mm and f/3.5, 13 s, and the highest ISO you are happy with. Focus on a bright star in Live View at 10×, shoot a test, and check the stars at 100%: points or lines?"}}]},

/* ---------- 6. Settings by scene ---------- */
{id:"scenes",n:6,title:"Settings by scene",short:"A cheat sheet",
 lede:"Nine scenes you will meet around Atlanta, each with settings to start from and the reason for them. Treat each card as your first frame, then read the histogram and adjust.",
 source:{name:"The Wandering Lens",url:WL,
  what:"travel location guides with plain-language camera settings, and short tip articles; its golden-hour settings piece is a good start. Its examples use an Olympus camera, so translate the numbers rather than copying them."},
 sections:[
  {id:"scenes-cards",h:"The cheat sheet",
   take:"Each card gives a full starting setup, one line of why, and the first thing to change if the frame comes out too dark.",
   body:[
    "Every setting comes from the chapters before: the aperture from the lens tests and diffraction, the shutter from your handheld limit or the look you want, and ISO from whatever is left. Where a card names an exact shutter speed for a kind of light, it comes from the light-level table in chapter 1 or the star rule in chapter 5. Real light varies, so check the histogram.",
    "The tripod line doesn't assume you own one: a railing or a wall plus the 2-second timer stands in wherever the scene allows."]},

  {id:"scenes-fix",h:"Too dark? Which setting to change first",
   take:"Change the setting the scene cares about least. That depends on whether the camera is in your hands or on a rest.",
   body:[
    "Each card ends with the first thing to change if the frame is too dark. The logic is always the same: of shutter, aperture and ISO, which one can this scene spare? Spend that one, and keep the one the picture depends on.",
    "<b>On a rest, with a still scene</b>, slow the shutter. The rest holds the camera and buildings don't move, so a longer time costs nothing. Keep ISO 100 and the sharp aperture.",
    "<b>Handheld</b>, the shutter is pinned near your handheld limit and the lens is often wide open already, so ISO is the one to raise. A grainy frame that is sharp is still a photo; a shaken one isn't.",
    "<b>When motion is the point</b>, as with trails or water, keep the shutter that makes the look and take the light from somewhere else, or simply let the exposure run longer if a longer blur suits it.",
    "<b>In Av</b> you don't set the shutter yourself: dial in plus exposure compensation and the camera slows the shutter for you. Watch the shutter speed in the viewfinder so it doesn't fall below your handheld limit."],
   t7:[
    "Exposure compensation in Av: hold the <b>Av button</b> and turn the Main Dial; each click is a third of a stop.",
    "In M: the Main Dial moves the shutter, and the Av button plus the Main Dial moves the aperture. Three clicks make a stop.",
    "ISO: the top cross key, then the left and right keys or the Main Dial, and SET."],
   try:{text:"Pick one card and shoot its scene this week. Then make a frame a stop too dark on purpose and fix it two ways: with the card's first change, and with a different setting. Compare the two at 100%.",link:"#level-3"}}]},

/* ---------- 7. Timelapse ---------- */
{id:"timelapse",n:7,title:"Timelapse",short:"Photos played as a movie",
 lede:"A timelapse is a few hundred photos taken minutes or seconds apart, then played back as a short movie. The gap between photos sets how fast the world moves. Shutter, steady settings and a plan for flicker decide whether it looks smooth.",
 source:{name:"B&H Explora: how to make smooth time-lapses",url:BH,
  what:"the frame maths, the half-the-gap shutter rule, why Auto modes cause flicker, and the case for ND filters in daylight. Written for any camera, so the T7 notes in this chapter are ours."},
 sections:[
  {id:"tl-what",h:"A timelapse is photos played as a movie",fig:"tlsim",
   take:"The gap between photos sets the speed. Photos needed = clip seconds × frames per second, at 24 or 30.",
   body:[
    "Take a photo every few seconds, then play the photos back at 24 or 30 frames a second. Everything speeds up. The gap sets how much: with a photo every 5 s and 24 frames a second, each second of the movie covers 120 s of real life. Multiply the gap by the frame rate.",
    "The other sum gives the number of photos. Photos = clip seconds × frames per second, so a 10-second clip at 24 fps needs 240. Divide the time you can spend by that number and you have the gap. B&H wants 24 fps for a cinema-smooth look; fewer frames a second starts to look choppy. Common choices are 24 or 30.",
    "Try the figure below. Pick a subject, move the gap, and watch what each second of the clip covers and how many photos it takes."]},

  {id:"tl-interval",h:"How long a gap for what",
   take:"Fast things want a short gap: 1 to 3 s for clouds, 2 to 3 s for traffic. Slow things want a long one: 10 to 30 s for shadows and the sun's path.",
   body:[
    "These gaps come from ExpertPhotography's guide, checked against B&H and Neil van Niekerk. Fast clouds: about 2 to 3 s. Slow clouds: at least 3 s. Traffic by day: 2 to 3 s. A big, fast crowd: 1 to 2 s; a slower one: 3 to 10 s.",
    "<b>Sunrise or sunset:</b> 3 to 5 s, shooting from about 20 minutes before the sun rises or sets to 20 minutes after. <b>Night traffic:</b> a shutter of about 5 s and a gap of 6 to 7 s. <b>Stars and the Milky Way:</b> a gap of at least 20 s, with the shutter under 10 s so the stars stay points.",
    "<b>Shadows crossing the ground:</b> 10 to 15 s. <b>The sun crossing the sky over half a day or more:</b> 20 to 30 s. Slower still: a growing plant, 1 to 2 photos an hour for 1 to 2 months; a building site, 10 to 20 photos a day.",
    "Your T7 has no built-in timer, and the laptop route starts at 5 s. For stills, gaps under 5 s, such as the 2 to 3 s for fast clouds or daytime traffic, need gphoto2 or a wired intervalometer. A sped-up movie needs neither: a 30 fps movie sped up 30× is a 1 s gap. The T7 section has all three routes."]},

  {id:"tl-shutter",h:"Shutter: about half the gap",
   take:"For smooth motion, keep the shutter open about half the gap. In daylight that needs an ND filter; at night it comes free.",
   body:[
    "B&H's rule: the ideal shutter is about half the gap. A photo every 60 s gets a 30 s shutter. A sharp, frozen frame in every picture makes motion jump, and blur between frames makes it flow. B&H calls this a good starting point, not a hard rule.",
    "<b>In daylight</b> the light is too strong for a long shutter. B&H says the only real fix is an <b>ND filter</b>, grey glass over the lens that cuts the light. You don't own one, so your daylight shutters will be short.",
    "<b>At night</b> a long shutter comes for free, because you need one anyway. Keep the gap longer than the shutter. The T7's longest set shutter is 30 s, and with long exposure noise reduction on, a shot can tie the camera up for as long again.",
    "The figure in the first section has a shutter switch: 1/250 s, half the gap, or the whole gap. Watch the traffic lights go from jumping dots to flowing trails."],
   try:{text:"On a tripod at a road at dusk, press the shutter yourself every 10 s with a 5 s shutter for 20 frames, then 20 more with a 1/60 s shutter. That lets in about 8 stops less light, so for the second set open the aperture and raise the ISO until the meter is back where it was, or the frames come out black. Flick through both sets. Which flows?",link:"#level-4"}},

  {id:"tl-flicker",h:"Keep every frame the same",
   take:"Flicker is brightness changing from frame to frame. Auto modes are the main cause, so set M and touch nothing.",
   body:[
    "B&H calls Auto modes the main culprit for flicker. If the camera re-meters every shot, the brightness jumps, and so does Auto ISO. So lock the settings in M and don't touch them once the run begins. Use manual focus, a fixed white balance (or shoot RAW), and switch the lens's image stabiliser off on a tripod.",
    "<b>Aperture flicker:</b> the T7 keeps the lens iris wide open and closes it to your aperture only for the moment of the shot, so it can land a hair differently each time. Shooting at the widest or the narrowest aperture the lens has can help.",
    "<b>One trick photographers use:</b> twist the lens just far enough that its contacts lose the camera. It stays mounted, and its iris stays where it was. The cost is that you can't change the aperture while it is twisted, and it hasn't been tested on your lenses. The author of LRTimelapse says he no longer cares about this flicker, because deflicker software in post fixes it.",
    "<b>Camera settings that get in the way:</b> turn long exposure noise reduction off, because it can double each shot's time. Set auto power off to Disable so the camera doesn't sleep mid-run. Not looking through the viewfinder? Fit the eyepiece cover, or stray light can darken the shots.",
    "Last, <b>lights can flicker too</b>. Some indoor lights, fluorescent and LED, flicker on their own, and a slow shutter may help."],
   try:{text:"On a tripod or braced on something solid, with a window view or a sky that is changing, press the shutter every 10 s for 20 frames in Av with Auto ISO, then 20 in M with ISO and white balance fixed. Flick through both. Which flickers?",link:"#level-3"}},

  {id:"tl-t7",h:"The T7 has no interval timer",
   take:"Three ways to get a timelapse out of it: speed up a movie today, run it from a laptop, or add a wired intervalometer.",
   body:[
    "Canon's manual has no interval timer or timelapse feature. That leaves three ways.",
    "<b>1. A movie, sped up.</b> You can do this today with nothing extra. Shoot a 1080p movie in manual exposure at 30p or 24p, then speed it up in a video editor. The speed is the gap × the frame rate, so a 30 fps movie at 30× is a 1 s gap, and a 24 fps one at 120× is 5 s. One clip stops at 4 GB, about 11 minutes, or at 29 min 59 s. The shutter can't be slower than 1/30 s, so motion looks choppier than a stills timelapse.",
    "<b>2. A laptop on USB.</b> Canon's EOS Utility 3 supports the T7 and has Remote Interval Timer Shooting, from a 5 s gap up to 99 min 59 s. The photos save to the laptop, which has to stay connected and awake, and a short gap may not keep up with the files. For gaps under 5 s, the command-line tool gphoto2 lists the EOS 2000D, the T7's other name. The number after --interval is the gap, so this takes 360 photos 3 s apart: <b>gphoto2 --interval 3 --frames 360 --capture-image-and-download</b>. It hasn't been tested here on a T7. Canon's Camera Connect phone app has no interval feature.",
    "<b>3. A wired intervalometer</b> is a small timer that plugs into the camera's remote terminal, the socket Canon's RS-60E3 remote switch uses. You don't own one; it is an option if you do this often.",
    "<b>Space and power:</b> a RAW photo is 30.3 MB and a JPEG Large/Fine 7.5 MB, so 240 frames come to about 7.3 GB of RAW or 1.8 GB of JPEG. A battery gives 600 shots through the viewfinder but 260 in Live View, so keep Live View off for long runs. At 24 fps, 600 shots make only a 25-second clip. You have 4 batteries, about 2,400 shots on paper."],
   t7:[
    "Movie: Mode Dial to the movie mode, then Movie menu 1, [Movie exposure]: Manual. Main Dial for shutter, Av button plus Main Dial for aperture, ISO button for ISO (100 to 6400).",
    "Keep the camera awake: Set-up menu 1, [Auto power off]: Disable. The screen still goes off after 30 minutes of nothing.",
    "Long exposure noise reduction: Custom Functions, C.Fn-4: set 0 (Off), or it can double each shot's time.",
    "Eyepiece cover: it hangs on the camera strap. Slide it into the eyepiece groove after you pull off the eyecup. Not needed in Live View or movie shooting."],
   try:{text:"Today, with nothing extra: set the T7 to movie mode, 1080p 30p, manual exposure, and film a cloudy sky for 5 minutes. Speed the clip up 30× in an editor. What gap does that equal?",link:"#level-1"}},

  {id:"tl-holygrail",h:"Day into night: the holy grail",
   take:"A shoot that runs from day to night needs the exposure to follow the light. Either step it by hand in M, or shoot Av and deflicker.",
   body:[
    "A day-to-night timelapse, the \"holy grail\", is hard because the light changes by many stops. One way is to stay in M and change the shutter or the ISO whenever the exposure has drifted about ⅓ of a stop. The LRTimelapse author says whole-stop steps are enough in most cases and cause less work in post.",
    "The other way is <b>Av with deflicker afterwards</b>. The camera keeps depth of field the same and changes the shutter as the light changes. That avoids frames lost to over or under exposure but needs more deflicker correction in post.",
    "<b>LRTimelapse</b> is the usual tool. Its free evaluation has the Holy Grail Wizard and visual deflicker, but is limited to 400 images (a 17-second clip at 24 fps), exports 720p or 1080p H.264 and is not for commercial use. The Wizard works only on sequences shot in M with the shutter and ISO changed. Check that it opens your T7 files before you plan a night around it."],
   try:{text:"Starting 20 minutes before sunset, press the shutter every 30 s in M. Each time the meter drifts ⅓ stop, step the shutter to follow it. How many steps did 40 minutes take?",link:"#level-6"}},

  {id:"tl-drone",h:"On the Mini 5 Pro",
   take:"Its Hyperlapse takes the photos and builds the movie. Free, Circle, Course Lock or Waypoint. Land before civil twilight ends.",
   body:[
    "The Mini 5 Pro takes photos at your interval and compiles them into a short video. It has four Hyperlapse modes, from a tutorial written for this drone. <b>Free</b>: you fly and tilt the gimbal. <b>Circle</b>: it orbits a subject. <b>Course Lock</b>: it holds its heading and flies a straight line. <b>Waypoint</b>: it follows a route you set. The app shows the interval, length and speed ranges.",
    "For a still timelapse, hover and use <b>Free</b> without moving; the tutorial author finds Free jumpy otherwise. Set manual exposure and a fixed white balance to avoid colour shifts. You can keep the originals as RAW or JPEG, and the app makes the movie: 4K at 24 fps in the tutorial's examples. Plan on about 15 minutes of actual shooting per battery.",
    "<b>Waypoint</b> routes are saved, so you can fly the same route again, which the manual says is for seeing seasons change and day-to-night. Check the route for obstacles each time, and set the obstacle avoidance action to Bypass or Brake, or the drone can't avoid anything.",
    "<b>Land before evening civil twilight ends.</b> The Mini 5 Pro has no anti-collision strobe, and its vision system is unavailable at night. For the later part of a day-to-night shot, use the T7 on the ground. See <a href=\"#drone-shots\">Drone shots</a> for the evening window."]},

  {id:"tl-assemble",h:"Photos to movie, free",
   take:"darktable develops the photos, ffmpeg turns them into a movie, and its deflicker filter smooths what's left.",
   body:[
    "<b>darktable</b> is a free RAW developer. It doesn't make video. Edit one frame until it looks right. In the lighttable, copy that frame's history stack, select every frame and paste. Then export the numbered JPEGs for ffmpeg.",
    "<b>ffmpeg</b> turns a numbered sequence into a movie. Set the frame rate before the input: <b>ffmpeg -framerate 24 -i img_%04d.jpg -c:v libx264 -pix_fmt yuv420p timelapse.mp4</b>. The pix_fmt part keeps the movie playable on fussy players. Put in your own file names.",
    "Camera file numbers don't start at 0 or 1, so tell ffmpeg where yours begin: add <b>-start_number 1234</b> before <b>-i</b>, with the number of your first file. Or use a glob: <b>-pattern_type glob -i 'img_*.jpg'</b> (not on the Windows builds). Add <b>-vf scale=-2:1080</b> to shrink 24 MP frames to 1080 lines; the -2 keeps the 3:2 shape.",
    "Flicker left over? ffmpeg's <b>deflicker</b> filter averages brightness across neighbouring frames of the finished clip: <b>-vf deflicker=mode=pm:size=10</b>. Scaling as well? Join the filters with a comma in one -vf: <b>-vf scale=-2:1080,deflicker=mode=pm:size=10</b>. Only the last -vf counts, so a second one replaces the first.",
    "A free editor works too. <b>DaVinci Resolve</b>'s free version tops out at 3840 × 2160, and <b>Shotcut</b> is free and open source with an image-sequence option. Neither has been tested here on a T7 sequence."],
   try:{text:"Take your 20-frame test sequence from the earlier sections, number it, and run the ffmpeg command at 24 fps. How long is the clip, and is it the length you expected?",link:"#level-5"}}]}
],

/* ---------- the cheat-sheet cards (plain text), in the order of a day ---------- */
scenes:[
 {id:"sunrise",title:"Sunrise landscape",
  when:"Sunrise, from the first colour until the sun clears the horizon",
  spot:"Stone Mountain's granite, the photo path's Level 3 sunrise (check opening hours before a pre-dawn climb)",
  lens:"18–55 at 18 mm",mode:"Av",aperture:"f/8 (f/11 if the foreground is very close)",
  shutter:"Av's choice; on a rest, any length is fine",iso:"100",
  focus:"Something about 2.5 m away, just past the 2.1 m hyperfocal distance: sharp from about 1.2 m to the horizon; then MF",
  wb:"Daylight, so the warm light stays warm",drive:"2-second timer with AEB at ±2: all three frames fire after the delay",
  tripod:"Yes, or a solid rock and the timer",
  why:"The sky is far brighter than the land at sunrise, so the bracket gives you a frame for each. f/8 and ISO 100 keep every frame as sharp and clean as the lens allows.",
  fixFirst:"Exposure compensation, +⅓ at a time. Av slows the shutter, and the rest keeps the camera still."},

 {id:"golden",title:"Golden hour in the park",
  when:"Low sun before sunset, coming from the side",
  spot:"Piedmont Park with the Midtown skyline (open 6 a.m. to 11 p.m.)",
  lens:"28–105 at about 50 mm",mode:"Av",aperture:"f/8",
  shutter:"About 1/250 s, Av's choice (golden hour, about EV 14)",iso:"100",
  focus:"One-Shot, centre point on the subject, then recompose",
  wb:"Daylight, so the warm light stays warm",drive:"Single shot",
  tripod:"No: 1/250 s is well inside the 1/80 s handheld limit at 50 mm",
  why:"Low side light shows the texture of trees, grass and stone. f/8 sits in the 28–105's sharp range, and the light is bright enough for ISO 100 handheld.",
  fixFirst:"Exposure compensation, +⅓ at a time. Av slows the shutter, and there is room down to about 1/80 s before shake."},

 {id:"water",title:"Silky water",
  when:"Dusk; leave before the park closes, 30 minutes after sunset",
  spot:"Vickery Creek dam at Roswell Mill (Chattahoochee River National Recreation Area)",
  lens:"18–55",mode:"M",aperture:"f/11 (f/16 only if you need a longer time; it softens the frame)",
  shutter:"Start near 1/2 s, then compare 1 s and 2 s",iso:"100",
  focus:"One-Shot on a rock at the water's edge, then MF",
  wb:"Daylight",drive:"2-second timer",
  tripod:"Yes, or a rock or railing and the timer",
  why:"The shutter makes the look: long enough to smooth the falling water while the rocks, which don't move, stay sharp. If the frame is too bright even at f/11 and ISO 100, wait for dimmer light.",
  fixFirst:"The shutter, longer. The water only gets silkier, and the rest keeps the rocks sharp."},

 {id:"telesunset",title:"Telephoto sunset on the skyline",
  when:"Just before sunset, the low sun on the towers",
  spot:"Kennesaw Mountain summit (gates about 6:30 a.m. to 6:30 p.m. in standard time, to 8:30 p.m. in daylight-saving time; cars left after closing are ticketed, so check the closing time against the sunset and leave by it; the summit road is closed to cars at weekends, so take the shuttle)",
  lens:"75–300 at 300 mm",mode:"M",aperture:"f/8",
  shutter:"1/500 s (about EV 13)",iso:"400",
  focus:"One-Shot, centre point on one tower",
  wb:"Daylight",drive:"Single shot",
  tripod:"Not needed at 1/500 s; a rail or wall helps",
  why:"At 300 mm shake rules: 1/500 s is the handheld limit and the lens has no stabilizer. f/8 gives better corners than the lens's widest f/5.6 there, so ISO 400 pays for both.",
  fixFirst:"ISO, to 800. The shutter can't go slower handheld at 300 mm, and f/5.6 is as wide as the lens opens there."},

 {id:"bluehour",title:"Blue-hour skyline",
  when:"Just after sunset, while the sky still has colour",
  spot:"Jackson Street Bridge (stay on the sidewalk; traffic runs right behind you)",
  lens:"18–55 at about 35 mm",mode:"M",aperture:"f/8",
  shutter:"1/15 s (about EV 10)",iso:"100",
  focus:"One-Shot, centre point on a building, then MF",
  wb:"Daylight, so the sky stays blue",drive:"2-second timer",
  tripod:"Yes, or brace the camera with the timer",
  why:"A skyline doesn't move, so a slow shutter costs nothing on a rest, and f/8 with ISO 100 gives the sharpest, cleanest file the camera can make.",
  fixFirst:"The shutter, a stop slower to 1/8 s. Nothing in the skyline moves."},

 {id:"flash",title:"Flash portrait at blue hour",
  when:"Just after sunset, the sky still bright enough to hold colour",
  spot:"Lake Clara Meer in Piedmont Park, Midtown behind (the park is open until 11 p.m.)",
  lens:"18–55 at 24–35 mm",mode:"M",aperture:"f/5.6",
  shutter:"1/125 s for the sky to start (about EV 10), slower as it fades; never faster than 1/200 s",iso:"400",
  focus:"One-Shot, centre point on the nearer eye",
  wb:"Daylight",drive:"2-second timer, or single shot",
  tripod:"Yes, so the sky stays sharp as the shutter slows",
  flash:"If you have the X1R receiver: the XPro transmitter on the T7's hot shoe, the X1R under the YN560 IV, and the YN560 set to M with its power set by hand (1/1 to 1/128; 1/16 is about the middle). The transmitter only fires it.\nNo receiver? Set the YN560 IV to S2, which ignores the pop-up's metering pre-flash, and fire it with the pop-up flash in sight of its sensor. Set the power by hand on the YN560; the pop-up adds some front light too.",
  why:"Two exposures share one frame: the shutter sets the sky and the city, and the flash, far briefer than the shutter, sets your friend. So fix the sky with the flash off first, then change only the flash power.",
  fixFirst:"For the sky, the shutter, slower (the tripod holds it). For your friend, only the YN560's power, one step up."},

 {id:"trails",title:"Light trails",
  when:"After blue hour, once the sky has gone dark",
  spot:"Jackson Street Bridge (stay on the sidewalk; busy traffic makes better trails)",
  lens:"18–55 at 18–35 mm",mode:"M",aperture:"f/11",
  shutter:"4 s to start (night traffic, about EV 5); longer for longer trails",iso:"100",
  focus:"One-Shot on a building or a lamp, then MF",
  wb:"Daylight (street lamps go warm; adjust later in RAW)",drive:"2-second timer",
  tripod:"Yes: the background has to stay still for the whole exposure",
  why:"Each trail is as bright as the aperture and ISO make it; the shutter sets how long the trails are and how bright the background gets. f/11 gives depth and time; diffraction is already plain there at 100%, and from f/16 it shows at normal size.",
  fixFirst:"The shutter, longer: 8 s doubles the light and stretches every trail."},

 {id:"street",title:"Handheld street at night",
  when:"After dark, where shop windows and street lights are on",
  spot:"BeltLine Eastside Trail near Ponce City Market",
  lens:"18–55 at 18 mm, stabilizer on",mode:"M",aperture:"f/3.5",
  shutter:"1/40 s (night street light, about EV 7)",iso:"400",
  focus:"One-Shot, centre point on your subject, then recompose",
  wb:"Daylight, or Auto (Ambience priority) to keep the lamps warm",drive:"Single shot; take a few of each",
  tripod:"No: the point is to move with the street",
  why:"1/40 s sits just inside the 1/30 s handheld limit at 18 mm, and f/3.5 is as wide as the lens opens, so ISO 400 makes up the rest. No need to jump to ISO 1600.",
  fixFirst:"ISO, to 800. The shutter is already near your handheld limit and the lens is wide open."},

 {id:"milkyway",title:"Milky Way core",
  when:"A moonless night in season, February to October (see the calendar in chapter 5)",
  spot:"A booked campsite at Vogel, Black Rock Mountain or Fort Mountain (the gates lock at 10 p.m.)",
  lens:"18–55 at 18 mm",mode:"M",aperture:"f/3.5 (wide open)",
  shutter:"13 s (the NPF limit at 18 mm and f/3.5)",iso:"As high as the histogram needs, up to 6400",
  focus:"MF: Live View, 10× on the brightest star",
  wb:"Any; shoot RAW and set it later",drive:"2-second timer",
  tripod:"Yes, essential",
  why:"Stars trail past about 13 s at 18 mm and f/3.5, and f/3.5 is the widest any of your lenses opens at that angle, so ISO is the only setting left to bring the light up.",
  fixFirst:"ISO, a stop at a time. The shutter is capped by the stars and the lens is already wide open."}
],

/* ---------- Further reading ---------- */
reading:[
 {name:"Alpha Universe: best camera settings for epic landscape shots",url:AU,
  what:"real landscape scenes with the settings used and the reasoning: start at the lens's sharpest aperture, then choose the shutter. Its numbers come from Sony full-frame cameras; on the T7, diffraction arrives sooner. Pairs with chapters 1 and 6."},
 {name:"Cambridge in Colour: using telephoto lenses",url:CIC,
  what:"why perspective comes from where you stand, and what a long lens really does to angle of view, compression and shake. The same site's diffraction tutorial goes deeper into chapter 3. Pairs with chapters 2 and 4."},
 {name:"Mark Galer",url:MG,
  what:"a free blog and video tutorials on Sony cameras and lenses, camera and custom settings, and Lightroom. Watch the camera-settings videos to see how one professional sets up a camera's menus, then find the T7's equivalents. Pairs with chapters 1 and 3."},
 {name:"PhotoPills: Milky Way photography guide",url:PP,
  what:"the full planning guide: the season, the moon, where the core sits, exposure and focus, and the PhotoPills app for planning a shoot. Pairs with chapter 5."},
 {name:"The Wandering Lens",url:WL,
  what:"travel location guides with the camera settings in plain language, and short tips on golden hour, street and travel shooting. Its examples use an Olympus camera, so translate the settings rather than copying them. Pairs with chapters 1 and 6."}
]
};
})();
