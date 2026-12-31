// 元のアクシオ自作パズルの盤面、ブロック形状、スコアルールを継承。
"use strict";
const COLS=10, ROWS=20;
const $=id=>document.getElementById(id);
const boardElem=$("board");
const TETROMINOS = [
  // I
  [
    [1, 1, 1, 1]
  ],
  // O
  [
    [1, 1],
    [1, 1]
  ],
  // T
  [
    [0, 1, 0],
    [1, 1, 1]
  ],
  // L
  [
    [1, 0, 0],
    [1, 1, 1]
  ],
  // J
  [
    [0, 0, 1],
    [1, 1, 1]
  ],
  // S
  [
    [0, 1, 1],
    [1, 1, 0]
  ],
  // Z
  [
    [1, 1, 0],
    [0, 1, 1]
  ]
];
const sounds={};
for(const name of ["start","drop","clear","rotate","gameover","stop","reset"])sounds[name]=new Audio("sounds/"+name+".mp3?v=20261231-sound");
const highKey="accioTetrisHighScore",soundKey="accioJewelSound";
let highScore=0,soundOn=true;
try{highScore=Math.max(0,Number(localStorage.getItem(highKey))||0);soundOn=localStorage.getItem(soundKey)!=="off"}catch{}
function playSE(name){if(!soundOn)return;const sound=sounds[name];try{sound.currentTime=0;sound.volume=1;const p=sound.play();if(p&&p.catch)p.catch(()=>{})}catch{}}
function store(key,val){try{localStorage.setItem(key,String(val))}catch{}}
let board=[],current=null,next=null,score=0,lines=0,level=1,state="ready",clearing=false,intervalId=null,clearTimer=null,epoch=0;
const cells=[],mini=[];
for(let i=0;i<ROWS*COLS;i++){const e=document.createElement("div");e.className="cell";boardElem.appendChild(e);cells.push(e)}
for(let i=0;i<16;i++){const e=document.createElement("div");e.className="mini-cell";$("next").appendChild(e);mini.push(e)}
function createPiece(){const i=Math.floor(Math.random()*TETROMINOS.length);const shape=TETROMINOS[i].map(row=>row.slice());return {shape,color:i+1,x:Math.floor(COLS/2-shape[0].length/2),y:0}}
function initBoard(){board=Array.from({length:ROWS},()=>Array(COLS).fill(0));current=null;next=createPiece()}
function collide(nx,ny,shape=current?.shape){if(!shape)return false;for(let y=0;y<shape.length;y++)for(let x=0;x<shape[y].length;x++)if(shape[y][x]){const bx=nx+x,by=ny+y;if(bx<0||bx>=COLS||by>=ROWS||(by>=0&&board[by][bx]!==0))return true}return false}
function ghostY(){if(!current||collide(current.x,current.y))return null;let y=current.y;while(!collide(current.x,y+1))y++;return y}
function draw(){const temp=board.map(r=>r.slice()),ghost=new Map();if(current){const gy=ghostY();for(let y=0;y<current.shape.length;y++)for(let x=0;x<current.shape[y].length;x++)if(current.shape[y][x]){const bx=current.x+x,by=current.y+y;if(gy!==null&&gy+y>=0&&gy+y<ROWS&&bx>=0&&bx<COLS)ghost.set((gy+y)*COLS+bx,current.color);if(by>=0&&by<ROWS&&bx>=0&&bx<COLS)temp[by][bx]=current.color}}
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const i=y*COLS+x,c=temp[y][x];cells[i].className=c?"cell filled gem-"+c:ghost.has(i)?"cell ghost gem-"+ghost.get(i):"cell"}}
function drawNext(){mini.forEach(c=>c.className="mini-cell");if(!next)return;const shape=next.shape,ox=Math.floor((4-shape[0].length)/2),oy=Math.floor((4-shape.length)/2);shape.forEach((row,y)=>row.forEach((c,x)=>{if(c)mini[(oy+y)*4+ox+x].className="mini-cell filled gem-"+next.color}))}
function updateScore(){if(score>highScore){highScore=score;store(highKey,highScore)}$("score").textContent=score.toLocaleString("ja-JP");$("highscore").textContent=highScore.toLocaleString("ja-JP");$("level").textContent=level;$("lines").textContent=lines}
function updateUI(){$("start-btn").disabled=state==="running"||state==="over";$("start-btn").textContent=state==="paused"?"▶ 再開":"▶ スタート";$("stop-btn").disabled=state!=="running";for(const id of ["left","right","down","rotate"])$(id).disabled=state!=="running"||clearing;
$("ready").classList.toggle("hidden",state!=="ready"&&state!=="paused");$("readyLabel").textContent=state==="paused"?"一時停止中":"準備はいい？";
$("gameOver").classList.toggle("hidden",state!=="over");$("sound-btn").textContent=soundOn?"♪ 音 ON":"♪ 音 OFF";$("sound-btn").setAttribute("aria-pressed",String(soundOn))}
function stopTimer(){if(intervalId!==null)clearInterval(intervalId);intervalId=null}
function schedule(){stopTimer();if(state==="running"&&!clearing)intervalId=setInterval(drop,Math.max(160,600-(level-1)*55))}
function newPiece(){current=next||createPiece();next=createPiece();drawNext();if(collide(current.x,current.y)){state="over";current=null;stopTimer();$("finalScore").textContent="スコア："+score.toLocaleString("ja-JP");$("status").textContent="おつかれさま！また挑戦してね。";playSE("gameover");draw();updateUI();return false}return true}
function startGame(){if(state==="running"||state==="over")return;state="running";if(!current&&!clearing&&!newPiece())return;playSE("start");$("status").textContent="横一列にそろえてみよう！";draw();updateUI();schedule()}
function stopGame(){if(state!=="running")return;state="paused";stopTimer();playSE("stop");updateUI()}
function resetGame(){epoch++;stopTimer();if(clearTimer!==null)clearTimeout(clearTimer);clearTimer=null;clearing=false;score=lines=0;level=1;state="ready";initBoard();updateScore();draw();drawNext();updateUI();playSE("reset");startGame()}
function merge(){if(!current)return;current.shape.forEach((row,y)=>row.forEach((c,x)=>{if(c){const by=current.y+y,bx=current.x+x;if(by>=0&&by<ROWS&&bx>=0&&bx<COLS)board[by][bx]=current.color}}));current=null}
function findFullLines(){const full=[];for(let y=0;y<ROWS;y++)if(board[y].every(c=>c!==0))full.push(y);return full}
function clearLinesNow(full){const remove=new Set(full);board=board.filter((_,y)=>!remove.has(y));while(board.length<ROWS)board.unshift(Array(COLS).fill(0));score+=full.length*100;lines+=full.length;const old=level;level=1+Math.floor(lines/5);updateScore();$("status").textContent=level>old?"レベル "+level+"！スピードアップ！":full.length+"ラインクリア！ +"+full.length*100;playSE("clear")}
function settle(){merge();playSE("drop");const full=findFullLines();if(!full.length){if(newPiece())draw();return}clearing=true;stopTimer();draw();full.forEach(y=>{for(let x=0;x<COLS;x++)cells[y*COLS+x].classList.add("line-clear")});updateUI();const token=epoch;clearTimer=setTimeout(()=>{if(token!==epoch)return;clearTimer=null;clearLinesNow(full);clearing=false;if(newPiece())draw();updateUI();schedule()},350)}
function drop(){if(state!=="running"||clearing||!current)return;if(!collide(current.x,current.y+1)){current.y++;draw()}else settle()}
function move(dx){if(state!=="running"||clearing||!current)return;if(!collide(current.x+dx,current.y)){current.x+=dx;draw()}}
function rotatePiece(){if(state!=="running"||clearing||!current)return;const old=current.shape,h=old.length,w=old[0].length;const rotated=Array.from({length:w},(_,x)=>Array.from({length:h},(_,y)=>old[h-1-y][x]));if(!collide(current.x,current.y,rotated)){current.shape=rotated;playSE("rotate");draw()}}
function toggleSound(){soundOn=!soundOn;store(soundKey,soundOn?"on":"off");if(!soundOn)for(const sound of Object.values(sounds)){try{sound.pause();sound.currentTime=0}catch{}}updateUI()}
$("start-btn").addEventListener("click",startGame);$("stop-btn").addEventListener("click",stopGame);$("reset-top-btn").addEventListener("click",resetGame);$("reset-btn").addEventListener("click",resetGame);$("sound-btn").addEventListener("click",toggleSound);
$("left").addEventListener("click",()=>move(-1));$("right").addEventListener("click",()=>move(1));$("down").addEventListener("click",drop);$("rotate").addEventListener("click",rotatePiece);
function resetHighScore(){highScore=0;store(highKey,0);$("highscore").textContent="0";$("status").textContent="最高記録をリセットしました。"}
$("reset-highscore-btn").addEventListener("click",resetHighScore);
document.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key)||state!=="running")return;if(e.target?.closest?.("input,textarea,select"))return;e.preventDefault();if(e.key==="ArrowLeft")move(-1);else if(e.key==="ArrowRight")move(1);else if(e.key==="ArrowDown")drop();else rotatePiece()});
initBoard();draw();drawNext();updateScore();updateUI();
