const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('ns',{action:(k,v)=>ipcRenderer.invoke('action',k,v),onState:fn=>ipcRenderer.on('state',(_,s)=>fn(s)),onToast:fn=>ipcRenderer.on('toast',(_,s)=>fn(s)),onFocus:fn=>ipcRenderer.on('focus-url',()=>fn())});
