// A rescue is complete only after hearing a clue, finding its animal, and
// returning that animal to the pictured habitat. No answer-card screen.
export const RESCUE_ANIMALS = [
  {id:'cow',home:'farm',sound:'sound_cow_moo',clues:['Moo! Find my farm friend.','I eat grass and give milk.','I have hooves and chew grass on the farm.']},
  {id:'monkey',home:'jungle',sound:'sound_monkey_chitter',clues:['Listen! Find the monkey.','I eat fruit in the trees.','I climb and swing through the trees.']},
  {id:'duck',home:'pond',sound:'sound_duck_quack',clues:['Quack! Find my swimming friend.','I paddle and look for seeds.','My webbed feet help me paddle.']},
  {id:'pig',home:'farm',sound:'sound_pig_oink',clues:['Oink! Find my muddy friend.','I sniff for food with my snout.','Mud helps me cool down on the farm.']},
  {id:'elephant',home:'jungle',sound:'sound_elephant_trumpet',clues:['Listen! Find the elephant.','I use my trunk to gather leaves.','My trunk helps me drink and pick up food.']},
  {id:'frog',home:'pond',sound:'sound_frog_croak',clues:['Ribbit! Find my hopping friend.','I catch little insects.','I lay eggs in water and hop on land.']},
];
export function rescueRound(level=0,round=0){
  level=Math.max(0,Math.floor(Number(level)||0));round=Math.max(0,Math.floor(Number(round)||0));
  const index=(level*3+round)%RESCUE_ANIMALS.length,target=RESCUE_ANIMALS[index];
  const count=level<2?3:level<6?4:6,choices=[target];
  for(let offset=1;choices.length<count;offset++)choices.push(RESCUE_ANIMALS[(index+offset)%RESCUE_ANIMALS.length]);
  // Change positions between trips without ever hiding the requested animal.
  const rotate=(level+round+1)%count;choices.push(...choices.splice(0,rotate));
  return{target,choices,clue:target.clues[Math.min(2,Math.floor(level/3))],stage:'find',returned:round,goal:3+Math.min(3,Math.floor(level/4))};
}
export function findRescueAnimal(model,id){if(model.stage!=='find'||id!==model.target.id)return false;model.stage='home';return true;}
export function returnRescueAnimal(model,home){if(model.stage!=='home'||home!==model.target.home)return false;model.stage='travel';return true;}
