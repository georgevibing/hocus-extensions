export interface KaomojiEntry {
  id: string;
  face: string;
  name: string;
  category: string;
  tags: string[];
}

export const KAOMOJI_CATEGORIES = [
  "Happy",
  "Shrug",
  "Table Flip",
  "Love",
  "Thinking",
  "Party",
  "Animals",
  "Sad",
  "Cool & Music",
] as const;

export const KAOMOJI_LIST: KaomojiEntry[] = [
  // Happy (16)
  { id: "happy-1", face: "(◕‿◕)", name: "Sweet Smile", category: "Happy", tags: ["smile", "joy", "cute"] },
  { id: "happy-2", face: "(^▽^)", name: "Big Grin", category: "Happy", tags: ["grin", "cheerful", "glad"] },
  { id: "happy-3", face: "(⌒‿⌒)", name: "Warm Smile", category: "Happy", tags: ["friendly", "content"] },
  { id: "happy-4", face: "(*^▽^*)", name: "Starry Smile", category: "Happy", tags: ["excited", "blush"] },
  { id: "happy-5", face: "(≧▽≦)", name: "Super Happy", category: "Happy", tags: ["yay", "thrilled", "laugh"] },
  { id: "happy-6", face: "(´▽`)", name: "Gentle Smile", category: "Happy", tags: ["soft", "relaxed"] },
  { id: "happy-7", face: "(＾▽＾)", name: "Cheerful", category: "Happy", tags: ["glad", "bright"] },
  { id: "happy-8", face: "ヽ(´▽`)/", name: "Open Arms", category: "Happy", tags: ["hug", "welcome", "yay"] },
  { id: "happy-9", face: "(o^▽^o)", name: "Rosy Cheeks", category: "Happy", tags: ["cute", "happy"] },
  { id: "happy-10", face: "(✿◠‿◠)", name: "Flower Smile", category: "Happy", tags: ["blossom", "peaceful"] },
  { id: "happy-11", face: "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", name: "Sparkle Magic", category: "Happy", tags: ["magic", "sparkles", "stars"] },
  { id: "happy-12", face: "(｡•̀ᴗ-)✧", name: "Wink Sparkle", category: "Happy", tags: ["wink", "gotcha", "confident"] },
  { id: "happy-13", face: "(๑˃̵ᴗ˂̵)و", name: "Fist Pump", category: "Happy", tags: ["yes", "victory", "success"] },
  { id: "happy-14", face: "(b ᵔ▽ᵔ)b", name: "Double Thumbs Up", category: "Happy", tags: ["approved", "good", "nice"] },
  { id: "happy-15", face: "(´∀`)", name: "Carefree", category: "Happy", tags: ["chill", "easygoing"] },
  { id: "happy-16", face: "(☆▽☆)", name: "Starstruck", category: "Happy", tags: ["amazed", "wow", "stars"] },

  // Shrug (12)
  { id: "shrug-1", face: "¯\\_(ツ)_/¯", name: "Classic Shrug", category: "Shrug", tags: ["dunno", "whatever", "idk"] },
  { id: "shrug-2", face: "¯\\_(◉‿◉)_/¯", name: "Wide-Eyed Shrug", category: "Shrug", tags: ["oops", "idk"] },
  { id: "shrug-3", face: "¯\\_(°_°)_/¯", name: "Blank Shrug", category: "Shrug", tags: ["confused", "whatever"] },
  { id: "shrug-4", face: "╮(╯▽╰)╭", name: "Sigh Shrug", category: "Shrug", tags: ["oh well", "meh"] },
  { id: "shrug-5", face: "┐(￣ヘ￣)┌", name: "Grumpy Shrug", category: "Shrug", tags: ["annoyed", "meh"] },
  { id: "shrug-6", face: "╮(─▽─)╭", name: "Relaxed Shrug", category: "Shrug", tags: ["chill", "who cares"] },
  { id: "shrug-7", face: "¯\\_( ͡° ͜ʖ ͡°)_/¯", name: "Lenny Shrug", category: "Shrug", tags: ["lenny", "smirk"] },
  { id: "shrug-8", face: "┐(´ー｀)┌", name: "Unbothered", category: "Shrug", tags: ["calm", "whatever"] },
  { id: "shrug-9", face: "¯\\(°_o)/¯", name: "Quizzical Shrug", category: "Shrug", tags: ["weird", "huh"] },
  { id: "shrug-10", face: "╮(︶▽︶)╭", name: "Peaceful Shrug", category: "Shrug", tags: ["zen", "accept"] },
  { id: "shrug-11", face: "┐(︶▽︶)┌", name: "No Idea", category: "Shrug", tags: ["dunno", "shrug"] },
  { id: "shrug-12", face: "¯\\_(⊙︿⊙)_/¯", name: "Worried Shrug", category: "Shrug", tags: ["nervous", "oops"] },

  // Table Flip (12)
  { id: "flip-1", face: "(╯°□°)╯︵ ┻━┻", name: "Classic Table Flip", category: "Table Flip", tags: ["rage", "angry", "flip"] },
  { id: "flip-2", face: "(ノಠ益ಠ)ノ彡┻━┻", name: "Furious Flip", category: "Table Flip", tags: ["mad", "fury", "anger"] },
  { id: "flip-3", face: "┻━┻ ︵ヽ(`Д´)ﾉ︵ ┻━┻", name: "Double Table Flip", category: "Table Flip", tags: ["chaos", "rage", "two tables"] },
  { id: "flip-4", face: "┬─┬ノ( º _ ºノ)", name: "Put Table Back", category: "Table Flip", tags: ["calm", "respect", "unflip"] },
  { id: "flip-5", face: "(╯°Д°)╯︵/(.□ . \\)", name: "Person Flip", category: "Table Flip", tags: ["throw", "rage"] },
  { id: "flip-6", face: "(┛◉Д◉)┛彡┻━┻", name: "Shocked Flip", category: "Table Flip", tags: ["wtf", "angry"] },
  { id: "flip-7", face: "(ﾉಥ益ಥ)ﾉ ┻━┻", name: "Crying Rage Flip", category: "Table Flip", tags: ["frustrated", "tears"] },
  { id: "flip-8", face: "ʕノ•ᴥ•ʔノ ︵ ┻━┻", name: "Bear Table Flip", category: "Table Flip", tags: ["bear", "angry"] },
  { id: "flip-9", face: "(╯ರ ~ ರ)╯︵ ┻━┻", name: "Annoyed Flip", category: "Table Flip", tags: ["done", "sigh"] },
  { id: "flip-10", face: "ಠ_ಠ", name: "Look of Disapproval", category: "Table Flip", tags: ["stare", "judge", "serious"] },
  { id: "flip-11", face: "(╬ Ò﹏Ó)", name: "Vein Pop", category: "Table Flip", tags: ["irritated", "mad"] },
  { id: "flip-12", face: "(ง'̀-'́)ง", name: "Fight Me", category: "Table Flip", tags: ["boxing", "ready", "duel"] },

  // Love (13)
  { id: "love-1", face: "(♥‿♥)", name: "Heart Eyes", category: "Love", tags: ["crush", "adore", "heart"] },
  { id: "love-2", face: "(づ￣ ³￣)づ", name: "Kiss & Hug", category: "Love", tags: ["smooch", "affection"] },
  { id: "love-3", face: "(｡♥‿♥｡)", name: "Blushing Hearts", category: "Love", tags: ["romantic", "sweet"] },
  { id: "love-4", face: "(っ˘з(˘⌣˘ )", name: "Cheek Kiss", category: "Love", tags: ["couple", "kiss"] },
  { id: "love-5", face: "(つ≧▽≦)つ", name: "Big Hug", category: "Love", tags: ["embrace", "cuddle"] },
  { id: "love-6", face: "(*˘︶˘*).｡.:*♡", name: "Dreamy Heart", category: "Love", tags: ["bliss", "love"] },
  { id: "love-7", face: "(´,,•ω•,,)♡", name: "Shy Love", category: "Love", tags: ["kawaii", "blush"] },
  { id: "love-8", face: "( ˘ ³˘)♥", name: "Blowing Kiss", category: "Love", tags: ["kiss", "muah"] },
  { id: "love-9", face: "♡( ◡‿◡ )", name: "Warm Heart", category: "Love", tags: ["care", "affection"] },
  { id: "love-10", face: "(っ´▽`)っ", name: "Warm Hug", category: "Love", tags: ["hug", "comfort"] },
  { id: "love-11", face: "(灬º‿º灬)♡", name: "Infatuated", category: "Love", tags: ["blush", "cute"] },
  { id: "love-12", face: "⊂(◉‿◉)つ", name: "Bear Hug", category: "Love", tags: ["hug", "friendly"] },
  { id: "love-13", face: "(づ｡◕‿‿◕｡)づ", name: "Sending Hugs", category: "Love", tags: ["hugs", "support"] },

  // Thinking (12)
  { id: "think-1", face: "(・_・;)", name: "Sweat Drop", category: "Thinking", tags: ["awkward", "nervous"] },
  { id: "think-2", face: "(¬_¬)", name: "Side Eye", category: "Thinking", tags: ["skeptical", "doubt"] },
  { id: "think-3", face: "(・・?)", name: "Question Mark", category: "Thinking", tags: ["huh", "confused"] },
  { id: "think-4", face: "(ー_ー;)", name: "Unimpressed", category: "Thinking", tags: ["meh", "flat"] },
  { id: "think-5", face: "(◎_◎;)", name: "Wide Shock", category: "Thinking", tags: ["surprised", "stunned"] },
  { id: "think-6", face: "(◔_◔)", name: "Eye Roll", category: "Thinking", tags: ["sarcasm", "sigh"] },
  { id: "think-7", face: "(￣～￣;)", name: "Pondering", category: "Thinking", tags: ["hmm", "curious"] },
  { id: "think-8", face: "(⊙_⊙)？", name: "Wait What?", category: "Thinking", tags: ["confused", "question"] },
  { id: "think-9", face: "(；一_一)", name: "Suspicious", category: "Thinking", tags: ["squint", "doubt"] },
  { id: "think-10", face: "(•ิ_•ิ)?", name: "Raised Brow", category: "Thinking", tags: ["curious", "hmm"] },
  { id: "think-11", face: "(͡° ͜ʖ ͡°)", name: "Lenny Face", category: "Thinking", tags: ["smirk", "mischief", "classic"] },
  { id: "think-12", face: "(°ロ°) !", name: "Eureka!", category: "Thinking", tags: ["idea", "shock", "realize"] },

  // Party (12)
  { id: "party-1", face: "ヾ(⌐■_■)ノ♪", name: "Cool Groove", category: "Party", tags: ["dance", "shades", "music"] },
  { id: "party-2", face: "└(^o^)┐", name: "Happy Dance", category: "Party", tags: ["boogie", "celebrate"] },
  { id: "party-3", face: "┌(・。・)┘♪", name: "Disco Step", category: "Party", tags: ["dance", "vibe"] },
  { id: "party-4", face: "ヽ(o＾▽＾o)ノ", name: "Cheering", category: "Party", tags: ["hooray", "woo"] },
  { id: "party-5", face: "\\(^o^)/", name: "Banzai!", category: "Party", tags: ["celebrate", "yay", "hands up"] },
  { id: "party-6", face: "(*^o^)人(^o^*)", name: "High Five", category: "Party", tags: ["team", "friends", "cheers"] },
  { id: "party-7", face: "( ^_^)／□☆□＼(^_^ )", name: "Cheers Toast", category: "Party", tags: ["drinks", "toast", "celebrate"] },
  { id: "party-8", face: "♪┏(・o･)┛♪", name: "Jamming Out", category: "Party", tags: ["party", "beat"] },
  { id: "party-9", face: "ヾ(＠⌒ー⌒＠)ノ", name: "Festive Wave", category: "Party", tags: ["hello", "joy"] },
  { id: "party-10", face: "(ﾉ´ヮ`)ﾉ*: ･ﾟ", name: "Confetti Toss", category: "Party", tags: ["sparkles", "party"] },
  { id: "party-11", face: "☆*:.｡.o(≧▽≦)o.｡.:*☆", name: "Grand Celebration", category: "Party", tags: ["fireworks", "yay"] },
  { id: "party-12", face: "ƪ(˘⌣˘)ʃ", name: "Smooth Moves", category: "Party", tags: ["chill", "dance"] },

  // Animals (14)
  { id: "animal-1", face: "ʕ•ᴥ•ʔ", name: "Classic Bear", category: "Animals", tags: ["bear", "cute", "kuma"] },
  { id: "animal-2", face: "ʕ •̀ ω •́ ʔ", name: "Determined Bear", category: "Animals", tags: ["bear", "ready"] },
  { id: "animal-3", face: "(=^･ω･^=)", name: "Whiskers Cat", category: "Animals", tags: ["cat", "neko", "kitty"] },
  { id: "animal-4", face: "(=^･ｪ･^=)", name: "Fluffy Cat", category: "Animals", tags: ["cat", "meow"] },
  { id: "animal-5", face: "ฅ^•ﻌ•^ฅ", name: "Cat Paws", category: "Animals", tags: ["cat", "paw", "kawaii"] },
  { id: "animal-6", face: "(^・x・^)", name: "Bunny Face", category: "Animals", tags: ["rabbit", "bunny"] },
  { id: "animal-7", face: "(\\(\\ ( -.-) o_(\")(\")", name: "Sleepy Bunny", category: "Animals", tags: ["rabbit", "nap"] },
  { id: "animal-8", face: "Uo･ｪ･oU", name: "Good Doggo", category: "Animals", tags: ["dog", "puppy", "woof"] },
  { id: "animal-9", face: "(❍ᴥ❍ʋ)", name: "Adventure Pup", category: "Animals", tags: ["dog", "jake"] },
  { id: "animal-10", face: "(•ө•)", name: "Little Bird", category: "Animals", tags: ["bird", "chick", "tweet"] },
  { id: "animal-11", face: "<コ:彡", name: "Squid", category: "Animals", tags: ["ocean", "sea", "squid"] },
  { id: "animal-12", face: "°))))><", name: "Swimming Fish", category: "Animals", tags: ["fish", "sea"] },
  { id: "animal-13", face: "(・∞・)", name: "Piggy Snout", category: "Animals", tags: ["pig", "oink"] },
  { id: "animal-14", face: "／(=´x`=)＼", name: "Long-Eared Rabbit", category: "Animals", tags: ["bunny", "ears"] },

  // Sad (11)
  { id: "sad-1", face: "(╥﹏╥)", name: "Waterfall Tears", category: "Sad", tags: ["cry", "sobbing", "sad"] },
  { id: "sad-2", face: "(T_T)", name: "Classic Crying", category: "Sad", tags: ["tears", "unhappy"] },
  { id: "sad-3", face: "(;_;)", name: "Sniffles", category: "Sad", tags: ["cry", "aww"] },
  { id: "sad-4", face: "(´；ω；`)", name: "Pleading Tears", category: "Sad", tags: ["sorry", "sad", "cute"] },
  { id: "sad-5", face: "(っ˘̩╭╮˘̩)っ", name: "Need a Hug", category: "Sad", tags: ["comfort", "lonely"] },
  { id: "sad-6", face: "(╯︵╰,)", name: "Downcast", category: "Sad", tags: ["disappointed", "blue"] },
  { id: "sad-7", face: "(｡•́︿•̀｡)", name: "Pouting", category: "Sad", tags: ["upset", "aww"] },
  { id: "sad-8", face: "(ಥ﹏ಥ)", name: "Emotional", category: "Sad", tags: ["moved", "tears"] },
  { id: "sad-9", face: "(×_×)", name: "Knocked Out", category: "Sad", tags: ["exhausted", "tired", "dead"] },
  { id: "sad-10", face: "(－_－) zzZ", name: "Fast Asleep", category: "Sad", tags: ["sleep", "tired", "nap"] },
  { id: "sad-11", face: "(-_-;)", name: "Exhausted Sigh", category: "Sad", tags: ["tired", "drained"] },

  // Cool & Music (10)
  { id: "cool-1", face: "(⌐■_■)", name: "Deal With It", category: "Cool & Music", tags: ["sunglasses", "cool", "boss"] },
  { id: "cool-2", face: "(•_•) ( •_•)>⌐■-■ (⌐■_■)", name: "Shades Sequence", category: "Cool & Music", tags: ["csi", "cool", "epic"] },
  { id: "cool-3", face: "(￣ー￣)ｂ", name: "Smooth Approval", category: "Cool & Music", tags: ["thumbs up", "slick"] },
  { id: "cool-4", face: "(☞ﾟヮﾟ)☞", name: "Finger Guns Right", category: "Cool & Music", tags: ["point", "ayy", "you got it"] },
  { id: "cool-5", face: "☜(ﾟヮﾟ☜)", name: "Finger Guns Left", category: "Cool & Music", tags: ["point", "right back"] },
  { id: "cool-6", face: "♫♪.ılılıll|̲̅̅●̲̅̅|̲̅̅=̲̅̅|̲̅̅●̲̅̅|llılılı.♫♪", name: "Boombox Beats", category: "Cool & Music", tags: ["music", "stereo", "beats"] },
  { id: "cool-7", face: "(~˘▾˘)~", name: "Vibing Right", category: "Cool & Music", tags: ["vibe", "groove"] },
  { id: "cool-8", face: "~(˘▾˘~)", name: "Vibing Left", category: "Cool & Music", tags: ["vibe", "chill"] },
  { id: "cool-9", face: "♪(´ε` )", name: "Whistling Tune", category: "Cool & Music", tags: ["whistle", "casual"] },
  { id: "cool-10", face: "( ͡~ ͜ʖ ͡°)", name: "Smooth Wink", category: "Cool & Music", tags: ["wink", "lenny", "cool"] },
];
