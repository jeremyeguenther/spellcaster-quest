// Word lists: WORDS[grade 0-4][tier 0-2] = "word|sentence", with ~ standing for the word.
// In each tier the first 14 words belong to that grade's first world and the rest (MORE, below) to its second.
const WORDS = [
[`cat|The ~ sat on my lap.
dog|My ~ can dig a hole.
sun|The ~ is hot today.
hat|A wizard has a tall ~.
pig|The pink ~ is in the mud.
bed|I sleep in my ~.
run|I can ~ very fast.
cup|I have milk in my ~.
red|The apple is ~.
big|An elephant is ~.
map|The ~ shows the way.
net|I got a bug in my ~.
jam|I like ~ on my toast.
bug|A little ~ is on the leaf.`,
`ship|The ~ is on the sea.
fish|A ~ can swim.
frog|The green ~ can hop.
jump|I can ~ over the rope.
hand|Hold my ~ when we cross the street.
nest|The bird has eggs in its ~.
stop|Cars ~ at the red light.
milk|A cow gives us ~.
duck|The ~ says quack.
shop|We buy food at the ~.
chin|Your ~ is under your mouth.
drum|I can bang on the ~.
went|We ~ to the park.
sand|I dig in the ~ at the beach.`,
`cake|We ate ~ at the party.
like|I ~ to play with you.
home|I go ~ after school.
tree|A bird sat in the ~.
rain|The ~ makes me wet.
play|Let us ~ a game.
book|I read a ~ at bedtime.
said|"Hello," ~ the wizard.
they|My friends said ~ will come.
bike|I ride my ~ to the park.
have|I ~ two hands.
moon|The ~ is out at night.
come|Please ~ to my house.
green|The grass is ~.`],
[`train|The ~ runs on a track.
sleep|I ~ in my bed at night.
black|The cat has ~ fur.
snack|I ate an apple for a ~.
clean|Please ~ your room.
stone|The wizard found a magic ~.
three|A tricycle has ~ wheels.
plant|We ~ seeds in the garden.
smile|A joke can make you ~.
brush|I ~ my teeth every day.
chair|Please sit in your ~.
start|The game will ~ soon.
store|We bought bread at the ~.
party|I had cake at my birthday ~.`,
`night|The stars come out at ~.
white|Snow is ~.
water|Fish live in ~.
happy|I am ~ to see you.
puppy|The ~ wagged its tail.
light|Turn on the ~ so we can see.
cloud|The big gray ~ brought rain.
mouse|A ~ ran off with the cheese.
apple|I ate a crunchy red ~.
under|The cat hid ~ the bed.
funny|The clown was very ~.
mouth|Open your ~ to eat.
crown|The king wore a gold ~.
bread|I made a sandwich with ~.`,
`because|I wore a coat ~ it was cold.
friend|My best ~ plays with me.
people|Many ~ came to the show.
every|I brush my teeth ~ day.
could|I wish I ~ fly.
where|Do you know ~ my shoes are?
about|This story is ~ a dragon.
again|That was fun! Let's do it ~.
school|I learn to read at ~.
always|I ~ wear a helmet on my bike.
little|The kitten is very ~.
before|Wash your hands ~ you eat.
kitchen|We cook dinner in the ~.
knight|The ~ wore shiny armor.`],
[`castle|The queen lives in a stone ~.
garden|Carrots grow in our ~.
number|Seven is my lucky ~.
winter|It snows here in ~.
pencil|I write with a sharp ~.
basket|We put the eggs in a ~.
summer|We swim in the lake every ~.
butter|I spread ~ on warm toast.
window|Look out the ~ at the snow.
monster|The furry ~ was really friendly.
planet|Earth is the ~ we live on.
turtle|The ~ hid inside its shell.
rocket|The ~ blasted into space.
yellow|A ripe banana is ~.`,
`dragon|The ~ breathed fire.
bridge|We crossed the river on a ~.
bright|The sun is very ~ today.
picture|I drew a ~ of my family.
morning|I eat breakfast in the ~.
thought|I ~ of a good idea.
brother|My ~ is older than me.
favorite|Pizza is my ~ food.
animals|We saw many ~ at the zoo.
caught|She ~ the ball with one hand.
writing|I am ~ a letter to my grandma.
quickly|The rabbit ran away ~.
through|The train went ~ the tunnel.
knock|Please ~ on the door first.`,
`beautiful|The sunset was pink and ~.
different|No two snowflakes match, so each is ~.
surprise|The party was a big ~.
another|May I have ~ cookie?
answer|Raise your hand if you know the ~.
minute|There are sixty seconds in a ~.
believe|Do you ~ in magic?
important|It is ~ to drink water.
together|We built the fort ~.
enough|Do we have ~ chairs for everyone?
laughed|We ~ at the funny joke.
special|Today is a ~ day.
climbed|The cat ~ up the tall tree.
library|We borrow books from the ~.`],
[`holiday|We visit my cousins on the ~.
blanket|I am cozy under my warm ~.
journey|The hero went on a long ~.
station|We waited for the train at the ~.
captain|The ~ steered the ship.
village|A small ~ stood by the river.
problem|We solved the math ~.
hundred|Ten times ten is one ~.
balance|I can ~ on one foot.
history|We learn about the past in ~ class.
capture|The knight tried to ~ the flag.
distance|It is a short ~ to the park.
mountain|Snow covered the top of the ~.
treasure|The pirates buried their ~.`,
`calendar|I marked my birthday on the ~.
exercise|Running is good ~.
medicine|The doctor gave me ~ for my cough.
neighbor|Our ~ lives next door.
breathe|Fish use gills to ~ in water.
decision|Choosing a pet is a big ~.
direction|Which ~ is north?
invisible|The magic cloak made her ~.
measure|Use a ruler to ~ the line.
remember|Please ~ to feed the cat.
adventure|The wizard set off on an ~.
dangerous|It is ~ to play with fire.
imagine|Close your eyes and ~ a castle.
weather|The ~ is sunny and warm.`,
`separate|Keep the clean and dirty socks ~.
language|Spanish is a ~ spoken in many countries.
knowledge|Reading gives you ~.
island|The ~ has water all around it.
ancient|The ~ temple was thousands of years old.
although|We had fun ~ it rained.
disappear|The magician made the coin ~.
probably|It will ~ snow tonight.
actually|I thought it was a stick, but it was ~ a snake.
scissors|Cut the paper with ~.
curious|The ~ kitten looked in the box.
restaurant|We ate dinner at a ~.
experience|Riding a camel was a new ~.
business|My aunt runs her own ~.`],
[`creature|A strange ~ crawled out of the cave.
electric|The ~ car runs on a battery.
continue|Please ~ reading to the next page.
opposite|Hot is the ~ of cold.
favorable|The wind was ~ for sailing.
ordinary|It looked like an ~ stick, but it was a wand.
pollution|Smoke from cars causes air ~.
celebrate|We ~ my birthday with cake.
telescope|We looked at Saturn through a ~.
dinosaur|The ~ bones were in the museum.
apologize|I want to ~ for being late.
multiply|If you ~ six by two, you get twelve.
volunteer|Mom is a ~ at the animal shelter.
magnificent|The palace was a ~ sight.`,
`necessary|Water is ~ for life.
government|The ~ makes laws for the country.
environment|Recycling helps protect the ~.
temperature|The ~ dropped below freezing.
receive|Did you ~ my letter?
foreign|She collects coins from ~ countries.
vegetable|Broccoli is a green ~.
desperate|The lost hikers were ~ for water.
muscle|Your heart is a strong ~.
committee|The ~ voted on the new playground.
scientist|The ~ worked in her lab.
courageous|The ~ firefighter saved the cat.
especially|I love fruit, ~ mangoes.
recommend|Which book do you ~?`,
`rhythm|Clap your hands to the ~ of the drum.
mysterious|A ~ light glowed in the woods.
conscience|My ~ told me to tell the truth.
embarrass|Please don't ~ me in front of my friends.
accommodate|The hotel can ~ two hundred guests.
occasion|A wedding is a special ~.
guarantee|I ~ that you will like this book.
mischievous|The ~ puppy chewed my shoe.
immediately|Come here ~!
parallel|Train tracks are ~ lines.
catastrophe|The flood was a ~ for the town.
exaggerate|Don't ~ the size of the fish you caught.
pronunciation|Listen to the ~ of the new word.
extraordinary|The wizard had ~ powers.`]
].map(g => g.map(t => t.split('\n').map(l => { const [w, s] = l.split('|'); return {w, s}; })));

const MORE = [
[`fox|The red ~ ran into the woods.
box|My toys are in a ~.
hen|The ~ sat on her eggs.
top|He is at the ~ of the hill.
wet|The rain got me ~.
six|A bug has ~ legs.
mud|The pig rolls in the ~.
hop|A bunny can ~.
ten|I have ~ toes.
fan|The ~ keeps me cool.
log|A frog sat on a ~.
van|We ride in a big ~.
pop|I can ~ the bubble.
zip|Please ~ up your coat.`,
`flag|The ~ waves in the wind.
crab|A ~ has two big claws.
sled|We ride the ~ on the snow.
clap|I ~ my hands.
swim|Fish can ~ all day.
tent|We sleep in a ~ at camp.
lamp|Turn on the ~ so I can see.
bath|I take a ~ to get clean.
bell|The ~ rings at school.
sock|I lost one ~.
wish|Make a ~ on a star.
lunch|I eat ~ at noon.
truck|The big ~ is loud.
spot|My dog has a black ~.`,
`game|We play a fun ~.
nose|I smell with my ~.
kite|My ~ flies up in the sky.
snow|The ~ is cold and white.
boat|The ~ floats on the lake.
feet|I put socks on my ~.
star|I see a ~ in the night sky.
bird|The ~ sings in the tree.
good|That was a ~ book.
look|Please ~ at my picture.
your|Is this ~ hat?
some|May I have ~ milk?
what|I know ~ you said.
were|We ~ at the park.`],
[`street|We live on a quiet ~.
spring|Flowers bloom in the ~.
plate|Put the food on your ~.
shell|I found a ~ on the beach.
sheep|The ~ has soft wool.
teeth|Brush your ~ before bed.
wheel|The bike has a flat ~.
brave|The ~ knight was not afraid.
drink|I ~ water when I am hot.
grass|The cow eats green ~.
cheese|The mouse ate the ~.
sweet|Candy tastes ~.
frost|There is ~ on the window.
globe|The ~ shows the whole world.`,
`paper|Draw a picture on the ~.
tiger|The ~ has orange and black stripes.
rabbit|The ~ has long ears.
kitten|A baby cat is a ~.
sister|My ~ and I share a room.
dollar|The toy costs one ~.
mitten|I lost one ~ in the snow.
round|A ball is ~.
house|Our ~ has a red door.
found|I ~ my lost shoe.
cookie|I ate a warm ~.
letter|I got a ~ in the mail.
sunny|It is a bright and ~ day.
river|The boat went down the ~.`,
`would|I ~ like some help, please.
should|You ~ wear a coat today.
their|The kids put on ~ boots.
other|Where is my ~ glove?
after|We play ~ lunch.
listen|Please ~ to the story.
pretty|What a ~ flower!
money|I save my ~ in a jar.
never|I have ~ seen a real dragon.
today|We are going to the zoo ~.
friday|The last day of the school week is ~.
laugh|Funny jokes make me ~.
eight|A spider has ~ legs.
climb|I can ~ to the top of the tree.`],
[`desert|A camel can live in the hot ~.
market|We buy fruit at the ~.
silver|The knight had a ~ sword.
candle|Blow out the ~ on the cake.
tunnel|The train went into a dark ~.
puzzle|This ~ has one hundred pieces.
saddle|Put the ~ on the horse.
insect|An ant is a small ~.
helmet|Wear a ~ when you ride a bike.
camel|The ~ has a hump on its back.
lemon|A ~ tastes sour.
shadow|My ~ follows me on sunny days.
pocket|I keep a coin in my ~.
bottle|The ~ is full of water.`,
`strange|I heard a ~ noise in the attic.
playground|We slide and swing at the ~.
sentence|Every ~ starts with a capital letter.
weight|The scale shows the ~ of the box.
carried|I ~ the heavy bag home.
stopped|The bus ~ at the corner.
sandwich|I ate a cheese ~ for lunch.
airplane|The ~ flew above the clouds.
birthday|I got a new bike for my ~.
square|A ~ has four equal sides.
wrong|I went the ~ way and got lost.
stretch|I ~ my arms when I wake up.
footprint|The bear left a ~ in the sand.
thirsty|I drink water when I am ~.`,
`usually|I ~ walk to school.
caterpillar|The ~ turned into a butterfly.
country|Canada is a large ~.
finally|We ~ reached the top of the hill.
heard|I ~ an owl last night.
piece|May I have a ~ of pie?
trouble|The puppy got into ~ for eating my shoe.
question|Raise your hand to ask a ~.
sincerely|I ended the letter with "~, Sam."
grocery|We buy milk at the ~ store.
quiet|Please be ~ in the library.
quite|The soup is ~ hot.
guess|Can you ~ my secret number?
mystery|The missing cookie was a ~.`],
[`monument|The stone ~ honors a hero.
cottage|The old woman lived in a tiny ~.
gigantic|The giant left ~ footprints.
whisper|We ~ when the baby is asleep.
lantern|The ~ lit up the dark path.
thunder|I heard ~ after the lightning flashed.
vanish|The ghost seemed to ~ into thin air.
swallow|Chew your food before you ~.
shallow|The water is ~ enough to stand in.
reptile|A lizard is a kind of ~.
costume|I wore a pirate ~ to the party.
ladder|Climb the ~ to reach the roof.
mosquito|A ~ bit me on the arm.
complete|I need one more card to ~ my set.`,
`decorate|We ~ the tree with lights.
surround|Tall trees ~ the lake.
frighten|Loud noises ~ my dog.
bicycle|I ride my ~ to school.
gentle|Be ~ with the baby chick.
ingredients|Flour and eggs are ~ in a cake.
sensible|Wearing boots in the rain is ~.
courage|It takes ~ to try something new.
photograph|She took a ~ of the sunset.
popular|Soccer is a very ~ sport.
rescue|The firefighters came to ~ the cat.
difference|Can you spot the ~ between the two pictures?
skeleton|Your ~ is made of bones.
exciting|The roller coaster was ~.`,
`february|Valentine's Day is in ~.
wednesday|The middle of the school week is ~.
straight|Draw a ~ line with your ruler.
thorough|The detective did a ~ search of the room.
beginning|The hero was lost at the ~ of the story.
height|The doctor measured my ~.
guard|A tall ~ stood by the palace door.
neighborhood|Everyone in our ~ came to the picnic.
exhausted|After the long hike, we were ~.
awkward|There was an ~ silence after the bad joke.
sword|The knight pulled the ~ from the stone.
stomach|My ~ growls when I am hungry.
soldier|The ~ marched in the parade.
vacation|We went to the beach on our summer ~.`],
[`mechanic|The ~ fixed the car's engine.
machinery|The factory is full of noisy ~.
invention|The light bulb was a brilliant ~.
hesitate|Do not ~ to ask for help.
fortunate|We were ~ to find shelter before the storm.
atmosphere|Earth's ~ is made of air.
instrument|The violin is a string ~.
transparent|Clean glass is ~.
satellite|The ~ orbits high above the planet.
navigate|Sailors used the stars to ~.
fragile|Handle the ~ vase with care.
persuade|I tried to ~ Dad to get a puppy.
gravity|We stay on the ground because of ~.
adjustment|A tiny ~ made the clock run on time.`,
`definitely|I will ~ be at your party.
privilege|Staying up late is a special ~.
curiosity|Her ~ led her to open the old trunk.
competition|Our team won the math ~.
appreciate|I ~ your help with my project.
independent|The colonies wanted to be ~ from Britain.
interrupt|Please don't ~ while I am speaking.
marvelous|The fireworks were a ~ sight.
opportunity|The trip was a great ~ to learn.
sufficient|We have ~ food for the whole week.
recognize|I didn't ~ you in that mask.
schedule|The bus ~ shows when it arrives.
exhibition|The museum opened a new ~ about robots.
architect|The ~ designed a tall building.`,
`conscious|He was ~ of a noise behind him.
maneuver|The pilot made a difficult ~ to land safely.
miniature|She built a ~ train that fits in one hand.
miscellaneous|The drawer was full of ~ items.
silhouette|I saw the ~ of a cat in the window.
questionnaire|Please fill out the ~ about our school.
bureau|She keeps her clothes in a ~.
nuisance|The buzzing fly was a ~.
persistent|The ~ inventor tried a hundred times.
sophisticated|The robot had a ~ computer brain.
enthusiastic|The ~ crowd cheered loudly.
unnecessary|An umbrella is ~ on a sunny day.
lieutenant|The ~ gave orders to the troops.
hypothesis|The scientist tested her ~ with an experiment.`]
];
MORE.forEach((g,i) => g.forEach((t,j) => t.split('\n').forEach(l => { const [w,s]=l.split('|'); WORDS[i][j].push({w, s}); })));
