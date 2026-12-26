// Word lists: WORDS[grade 0-4][tier 0-2] = "word|sentence", with ~ standing for the word.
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
