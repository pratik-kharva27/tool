import React,{useEffect,useState,useRef} from 'react';

export default function CameraEffects({stream,sharing,off,onEffect}){
  const [notice,say]=useState('');
  const [busy,wait]=useState(false);
  const cleanup=useRef(null);
  const camera=stream?.getVideoTracks()[0];
  const blur=camera?.getCapabilities?.().backgroundBlur?.includes?.(true);
  useEffect(()=>()=>cleanup.current?.(),[camera]);

  async function change(file,blurOn=false){
    if(!camera||busy)return;
    wait(true);say('');
    try{
      if(blur)await camera.applyConstraints({backgroundBlur:{exact:blurOn}});
      if(!file){
        await onEffect(null);
        cleanup.current?.();
        cleanup.current=null;
        say(blurOn?'Background blur on.':'Original camera restored.');
        return;
      }
      if(!['image/jpeg','image/png'].includes(file.type)||file.size>5000000)throw Error('Use a PNG or JPEG under 5 MB.');
      const image=await createImageBitmap(file);
      const video=document.createElement('video');
      video.muted=true;video.playsInline=true;
      video.srcObject=new MediaStream([camera]);
      const canvas=document.createElement('canvas');
      canvas.width=640;canvas.height=360;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      let timer,output;
      const release=()=>{clearInterval(timer);video.pause();video.srcObject=null;image.close();output?.stop();};
      try{
        await video.play();
        const draw=()=>{
          if(camera.readyState==='ended'){release();return;}
          ctx.fillStyle='black';ctx.fillRect(0,0,640,360);
          if(!camera.enabled)return;
          ctx.drawImage(video,0,0,640,360);
          const frame=ctx.getImageData(0,0,640,360);
          const pixels=frame.data;
          for(let i=0;i<pixels.length;i+=4){
            const excess=pixels[i+1]-Math.max(pixels[i],pixels[i+2]);
            if(excess>30)pixels[i+3]=Math.max(0,255-(excess-30)*8);
          }
          ctx.putImageData(frame,0,0);
          ctx.globalCompositeOperation='destination-over';
          ctx.drawImage(image,0,0,640,360);
          ctx.globalCompositeOperation='source-over';
        };
        draw();
        output=canvas.captureStream(15).getVideoTracks()[0];
        timer=setInterval(draw,67);
        await onEffect(output);
        cleanup.current?.();
        cleanup.current=release;
        say('Green screen background on. Check your preview.');
      }catch(e){release();throw e;}
    }catch(e){say(e.message || 'Camera effect unavailable.');}
    finally{wait(false);}
  }
  if(!camera)return null;
  return <details className="bg-dark-800 text-sm text-white px-3">
    <summary className="cursor-pointer">Camera effects</summary>
    <fieldset className="flex flex-wrap gap-3 py-2" disabled={busy||sharing||off}>
      {blur?<button onClick={()=>change(null,true)}>Blur background</button>:<span>Camera blur unavailable on this device.</span>}
      <button onClick={()=>change(null)}>Original camera</button>
      <label>Replace green screen (PNG or JPEG) <input type="file" accept="image/png,image/jpeg" onChange={e=>{
        const file=e.target.files[0];e.target.value='';if(file)change(file);
      }}/></label>
    </fieldset>
    <p>Use a solid green backdrop. Effects may leave parts of your room visible.</p>
    <p role="status">{notice}</p>
  </details>;
}
