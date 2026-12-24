// Fictional incidents for the classroom, not estimates of actual historical casualty rates.
// Each pair of orders faces two different sets of conditions. A replay keeps the clue.
// The numbers on a branch are deaths and wounds in the focal group, including anyone
// already seen falling in the film. The rest of the wave is calculated separately.
const votes21=[
 {
  ask:'Which way should Ellis carry the warning?',
  orders:[
   ['Take the shortcut','Fast, but above ground','Ellis crosses open ground in 20 seconds.'],
   ['Stay in the trench','More cover, longer route','The trench walls hide Ellis. A delay puts the next post at risk.']
  ],
  prompts:['Who needs the warning first?','Will Ellis be seen before he arrives?'],
  cases:[
   ['Smoke covers the field. A collapsed wall blocks the trench.',
    [0,0,'The smoke hides Ellis. His warning reaches the next post in time.'],
    [1,2,'Ellis climbs over the fallen wall. The warning comes too late.']],
   ['A flare lights the field. The trench is clear all the way.',
    [2,2,'The flare exposes Ellis. He falls, and the next post gets no warning.'],
    [0,1,'Below the trench wall, Ellis slips past the flare and delivers the warning.']]
  ],sounds:['move','move']
 },
 {
  ask:'When should the bearers leave the crater?',
  orders:[
   ['Carry him now','Quicker care, exposed bearers','The bearers must stand to lift the stretcher over the rim.'],
   ['Wait for dark','Harder to see, longer delay','The rim shelters the party while they wait for nightfall.']
  ],
  prompts:['Who is at risk if you move?','How safe is the crater itself?'],
  cases:[
   ['Mud slides into the crater. Smoke drifts across the way back.',
    [0,1,'Smoke hides the stretcher party. They reach the aid post before the rim gives way.'],
    [1,3,'The rim collapses. The men digging out the bearers come under fire.']],
   ['Rifle fire sweeps the rim. The sun is almost down.',
    [1,2,'A bearer falls. His replacements come under fire crossing the same rim.'],
    [0,1,'The bearers wait until dusk and carry their patient out unseen.']]
  ],sounds:['flooded15','move'],included:'Includes the wounded man on the stretcher.'
 },
 {
  ask:'Who gets the last drum of ammunition?',
  orders:[
   ['Cover the patrol','Protect the men coming back','Use the last drum while the patrol crosses the gap.'],
   ['Save the drum','Protect the trench later','The patrol must reach safety without the Lewis gun.']
  ],
  prompts:['Where is the patrol now?','How long must the ammunition last?'],
  cases:[
   ['The patrol is behind a bank. More helmets appear at the wire.',
    [2,3,'The bank already sheltered the patrol. The gun runs dry as more men reach the wire.'],
    [0,2,'The patrol crawls along the bank. The crew still has a full drum when the rush comes.']],
   ['The patrol is stuck in the open. The next ammunition box is one turn away.',
    [0,1,'The patrol gets back under cover. A fresh box arrives as the gun falls silent.'],
    [2,2,'The patrol takes the full burst. The next box arrives too late for them.']]
  ],sounds:['maxim','kit15']
 },
 {
  ask:'Two men are missing beyond the bend. How will you get them back?',
  orders:[
   ['Send a search party','Reach them, risk more men','Two men go around the turn and lose sight of the others.'],
   ['Call them back','Stay together, risk being heard','Shout from cover. The missing men must walk back unaided.']
  ],
  prompts:['Can the missing men walk?','What does a sharp turn hide?'],
  cases:[
   ['A voice answers once. Then you hear coughing under fallen timber.',
    [0,1,'The search party lifts the timber. One man helps his wounded mate back.'],
    [1,2,'The trapped men cannot move. Their reply gives away the position to a patrol.']],
   ['Two familiar voices are coming closer. More boots follow behind them.',
    [1,3,'The search party meets the returning pair at the turn. Four men are caught in the crush.'],
    [0,0,'Your call guides the pair back. The bend hides them from their pursuers.']]
  ],sounds:['move','lock']
 },
 {
  ask:'The lookout can see only half the ruins. What now?',
  orders:[
   ['Move the lookout','New angle, risk the crossing','He carries the periscope to the next wall for a wider view.'],
   ['Wait for a report','Stay protected, lose time','Wait for the other lookout to send word about the blind side.']
  ],
  prompts:['What can the periscope miss?','How old is the last report?'],
  cases:[
   ['The other lookout’s phone is dead. A sunken path leads to the next wall.',
    [0,1,'The low path hides the lookout. From the next wall he spots men in the yard.'],
    [2,2,'No report comes down the broken line. The first warning is a shot from the yard.']],
   ['A runner is on his way back. Bullets chip the wall across the street.',
    [1,3,'The lookout is hit in the street. Men leave cover to carry him back.'],
    [0,0,'The runner brings the missing report. The lookout stays safe behind the bricks.']]
  ],sounds:['move','kit15']
 },
 {
  ask:'Arthur hears a man in the rubble. How should he help?',
  orders:[
   ['Guide him by voice','Stay behind the wall','Arthur calls out directions. The man has to move on his own.'],
   ['Go and get him','Give direct help, risk the rescuers','Arthur and a friend leave cover to bring him back.']
  ],
  prompts:['Can the man follow directions?','Would a rescue put others at risk?'],
  cases:[
   ['“I can walk!” he shouts. Shots strike the open doorway.',
    [0,0,'Arthur calls him to the cellar steps. Both stay clear of the doorway.'],
    [1,2,'The rescuers cross the doorway under fire. The man was already on his feet.']],
   ['“My leg’s caught!” he calls. Dust hangs thick over the doorway.',
    [1,3,'He cannot move alone. As the dust clears, a later rescue party is caught in the open.'],
    [0,1,'Arthur and his mate lift a fallen beam. The injured man gets out under cover of dust.']]
  ],sounds:['mail15','move']
 },
 {
  ask:'The British are outnumbered at the bend. What do you order?',
  orders:[
   ['Send help forward','Help the isolated men','More men enter the narrow trench to help the front section.'],
   ['Bring them back','Regroup behind the turn','The front section must get back without help.']
  ],
  prompts:['Who can reach the wounded?','Will more men fit through the gap?'],
  cases:[
   ['The side passage is open. Two wounded men cannot walk back alone.',
    [1,2,'Help comes through the side passage. The survivors carry both wounded men back.'],
    [2,4,'Men turn back for their wounded mates. The group is caught in the passage.']],
   ['A shell has narrowed the passage. The survivors are already moving back.',
    [3,3,'Two groups meet in the narrow passage. The jam leaves the front men exposed.'],
    [1,0,'The survivors slip through the gap in single file and regroup behind the bend.']]
  ],sounds:['grapple','move'],included:'Includes the soldier lost at the bend.'
 }
];
// A second group getting through still increases casualties elsewhere in the breach.
// Cap both alternatives against the same pre-decision roster, even in practice.
function cost21(branch,through,available){
 const [d,w,why]=branch,other=Math.max(0,through-1),fatal=Math.floor(other/3);
 const killed=Math.min(available,d+fatal);
 const hurt=Math.min(available-killed,w+other-fatal);
 return {killed,hurt,why}
}
