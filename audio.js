/* A small original three-beat tune. No sampled performances. */
(function(root) {
  'use strict';
  const cues={
    click:[76], wrong:[59,54], found:[72,76], start:[62,69,74],
    correct:[69,74,78,81], finish:[62,66,69,74,78,81,86]
  };
  const bars=[
    [50,66,69,74,76,78],[50,66,69,81,78,74],
    [45,64,73,76,74,73],[45,64,73,69,71,73],
    [43,62,71,74,71,67],[50,66,69,66,69,74],
    [45,64,73,76,78,73],[50,66,69,74,0,0]
  ];
  let context,bus,timer,playing=false,index=0,next=0,noise,wind;
  function note(midi,at,volume,duration){
    if(!midi)return;
    for(const harmonic of [1,2,3]) {
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type=harmonic===1?'triangle':'sine';
      oscillator.frequency.setValueAtTime(440*Math.pow(2,(midi-69)/12)*harmonic,at);
      gain.gain.setValueAtTime(.00001,at);
      gain.gain.exponentialRampToValueAtTime(volume/(harmonic*harmonic),at+.008);
      gain.gain.exponentialRampToValueAtTime(.00001,at+duration/Math.sqrt(harmonic));
      oscillator.connect(gain);gain.connect(bus);
      oscillator.start(at);oscillator.stop(at+duration+.01);
    }
  }
  function schedule(){
    if(!playing)return;
    const beat=.34;
    if(next<context.currentTime)next=context.currentTime+.01;
    while(next<context.currentTime+.2) {
      const [bass,first,second,...tune]=bars[index];
      note(bass,next,.076,1.03);
      for(let i=0;i<3;i++) {
        const t=next+i*beat;
        note(tune[i],t,.068,.68);
        if(i){
          note(first,t+.027,.033,.48);
          note(second,t+.047,.029,.39);
        }
      }
      index=(index+1)%bars.length;
      next+=beat*(index===0?6:3);
    }
  }
  function set(on){
    const Context=root.AudioContext||root.webkitAudioContext;
    if(!Context||playing===Boolean(on))return;
    if(!on){
      playing=false;
      root.clearInterval(timer);bus.gain.setTargetAtTime(0,context.currentTime,.025);
      // Stop the looping wind bed instead of leaving it running into a muted bus.
      try{wind?.stop();}catch{}
      wind=null;
      return;
    }
    try{
      context=context||new Context();context.resume().catch(()=>{});
      // One shared bus: repeated toggles must not pile up silent gain nodes.
      if(!bus){bus=context.createGain();bus.connect(context.destination);}
      bus.gain.cancelScheduledValues?.(context.currentTime);
      bus.gain.setValueAtTime(.63,context.currentTime);
      playing=true;next=context.currentTime+.04;index=0;schedule();
      ambience();
      timer=root.setInterval(schedule,130);
    } catch {playing=false;}
  }
  // Quiet outdoor bed: filtered wind plus a few sparse two-note bird calls.
  function ambience(){
    if(!context||!context.createBuffer||!context.createBufferSource||!context.createBiquadFilter)return;
    try{
      const airBuffer=context.createBuffer(1,Math.floor(context.sampleRate*1.6),context.sampleRate);
      const samples=airBuffer.getChannelData(0);
      let last=0;
      for(let i=0;i<samples.length;i++){last=last*.982+(Math.random()*2-1)*.14;samples[i]=last;}
      wind=context.createBufferSource();wind.buffer=airBuffer;wind.loop=true;
      const air=context.createBiquadFilter();air.type='lowpass';air.frequency.setValueAtTime(280,context.currentTime);
      const envelope=context.createGain();
      envelope.gain.setValueAtTime(.00001,context.currentTime);
      envelope.gain.exponentialRampToValueAtTime(.024,context.currentTime+.9);
      wind.connect(air);air.connect(envelope);envelope.connect(bus);
      wind.start(context.currentTime);
      for(let i=0;i<7;i++){
        const at=context.currentTime+2.5+i*6.2+Math.random()*2.4;
        note(101+Math.floor(Math.random()*5),at,.010,.11);
        note(106+Math.floor(Math.random()*4),at+.13,.007,.09);
      }
    }catch{}
  }
  // A soft original footstep for the walking mode; synthesised, no samples.
  function step(){
    if(!playing||!context||!context.createBuffer||!context.createBufferSource||!context.createBiquadFilter)return;
    try{
      if(!noise){
        noise=context.createBuffer(1,Math.floor(context.sampleRate*.12),context.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
      }
      const at=context.currentTime,source=context.createBufferSource(),filter=context.createBiquadFilter(),envelope=context.createGain();
      source.buffer=noise;
      filter.type='bandpass';filter.frequency.setValueAtTime(680+Math.random()*320,at);
      envelope.gain.setValueAtTime(.00001,at);
      envelope.gain.exponentialRampToValueAtTime(.07,at+.012);
      envelope.gain.exponentialRampToValueAtTime(.00001,at+.11);
      source.connect(filter);filter.connect(envelope);envelope.connect(bus);
      source.start(at);source.stop(at+.13);
    }catch{}
  }
  function play(key){
    if(!playing)return;
    if(key==='step'){step();return;}
    if(!cues[key])return;
    cues[key].forEach((m,i)=>note(m,context.currentTime+i*.091,key==='click'?.061:.13,key==='click'?.14:.53));
  }
  root.VF_AUDIO={set,play};
})(globalThis);
