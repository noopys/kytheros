import { range, texture } from './art.js';

export function createBroadcast(data) {
  const { timeline: beat, quarterPoints } = data;
  const { ctx, map } = texture(768, 432);
  const edges = [[beat.firstPoint,8.60],[8.68,beat.halftime],[9.57,10.02],[10.11,beat.answer]];
  const teams = ['#e84253','#dedbd5'];
  const text = (label, x, y, size, fill = '#f6eddc', font = 'Terminal', align = 'left') => {
    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.fillText(label,x,y);
  };
  function field(t) {
    ctx.fillStyle = '#2b694d';
    ctx.fillRect(0,0,768,432);
    ctx.fillStyle = '#a92b40';
    ctx.fillRect(0, 9, 768, 137);
    ctx.fillRect(0,0,768,9);
    text('OHIO STATE',384,103,60,'#f8e8dd','Pixel','center');
    for (let row=0; row<6; row++) {
      ctx.fillStyle = row % 2 ? '#3f7955' : '#326c4c';
      ctx.fillRect(0,145+row*54,768,54);
      ctx.fillStyle = '#94ab92';
      ctx.fillRect(0,145+row*54,768,2);
      for (let x = 15; x<768; x+=56) ctx.fillRect(x, 168+row*54, 8,2);
    }
    const phase = (t*.34)%1;
    for (const side of [0,1]) {
      for (let i=0; i<9; i++) {
        const move = range(phase,.17,.87);
        const x = 138+i*60 + Math.sin(i*1.72+t*2)*22*move;
        const y = 248+side*64 + (side ? -102 : 56)*move + Math.sin(i*2.2)*14;
        const stride = 3*Math.sin(49*t + i);
        ctx.fillStyle = '#214539';
        ctx.fillRect(x-6,y+13,27,7);
        ctx.fillStyle = '#d9ded3';
        ctx.fillRect(x-6,y+5+stride,5,10);
        ctx.fillRect(x+5,y+5-stride,5,10);
        ctx.fillStyle = teams[side];
        ctx.fillRect(x-11,y-10,22,15);
        ctx.fillStyle = side ? '#ffd55b' : '#d9ded3';
        ctx.fillRect(x-6,y-20,12,12);
        ctx.fillStyle = side ? '#203454' : '#b8283d';
        ctx.fillRect(x-2,y-20,4,10);
      }
    }
    ctx.fillStyle = '#152336';
    ctx.fillRect(0,384,768,48);
    ctx.fillStyle = '#ab3044';
    ctx.fillRect(0,384,9,48);
    text('OHIO STATE  /  MICHIGAN',23,418,37);
  }

  function scoring(t) {
    ctx.fillStyle = '#16283b';
    ctx.fillRect(0,0,768,432);
    ctx.fillStyle = '#a53245';
    ctx.fillRect(0,0,768,60);
    text(t >= beat.answer ? 'FINAL SCORE' : 'SCORING BY QUARTER',36,39,23,'#fff1d9','Pixel');
    const earned = quarterPoints.map((points,index) => {
      const [from,to] = edges[index];
      if (t < from) return 0;
      if (t >= to) return points;
      return 1 + Math.floor((points-1) * range(t,from,to));
    });
    text('OHIO ST',37,103,45);
    text(String(earned.reduce((a,b) => a+b,0)),39,190,77,'#ff9292','Pixel');
    text('MICHIGAN',37,265,44,'#ffe29a');
    text('0',39,359,77,'#ffe29a','Pixel');
    ctx.fillStyle = '#4a5869';
    ctx.fillRect(284,79,3,284);
    earned.forEach((points,index) => {
      const y = 96+index*69;
      text(`Q${index+1}`,320,y+27,36,'#eee2d5');
      for (let j=0; j<points; j++) {
        const [start,end] = edges[index];
        const enter = start+(end-start)*j/(quarterPoints[index]-1);
        const tileX = 386 + (j%7)*37;
        const tileY = y + Math.floor(j/7)*26;
        ctx.fillStyle = t-enter < .125 ? '#ffe0b0' : index%2 ? '#e26468' : '#f38a80';
        ctx.fillRect(tileX,tileY,28,20);
        ctx.fillStyle = '#ffb0a0';
        ctx.fillRect(tileX,tileY,28,4);
      }
      if (points > 0) text(`+${points}`,731,y+29,40,'#ffccad','Terminal','right');
    });
    text('1 BLOCK = 1 POINT',321,397,32,'#b9c8d1');
  }

  function paint(t) {
    if (t < beat.reveal+.14) field(t);
    else scoring(t);
    const switchAmount = 1-range(t,beat.reveal,beat.reveal+.22);
    if (t >= beat.reveal && switchAmount > 0) {
      ctx.fillStyle = `rgba(224,234,249,${switchAmount*.43})`;
      for (let y=0; y<432; y+=26) ctx.fillRect(0,y+7*Math.sin(y+t*200),768,9);
    }
    const mute = range(t,beat.remote,beat.remote+.10);
    if (mute > 0) {
      ctx.fillStyle = `rgba(9,13,25,${.24*mute})`;
      ctx.fillRect(0,0,768,432);
      ctx.fillStyle = '#172338';
      ctx.fillRect(540,365,194,49);
      text('MUTED',562,400,39,'#fff1d8');
    }
    ctx.fillStyle = 'rgba(4,11,24,0.10)';
    for (let y=0; y<432; y+=5) ctx.fillRect(0,y,768,1);
    map.needsUpdate = true;
  }
  return { map, paint };
}
