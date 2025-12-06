# Micro-Frontend:

Implementation Steps: 

Prerequisites 

Node LTS (v18+ recommended) and npm 

Angular CLI 19: npm i -g @angular/cli@19 

Two Angular apps: 

host-app (acts as dynamic host) 

remote-app (acts as federated remote) 

Step 1: Install Native Federation (both apps) 

npm i @angular-architects/native-federation@19 --save 
 

Step 2: Initialize Federation 

2.1 Host (dynamic host) 

ng g @angular-architects/native-federation:init --project host-app --port 4200 --type dynamic-host 
 

2.2 Remote 

ng g @angular-architects/native-federation:init --project remote-app --port 4201 --type remote 
 
This generator wires required polyfills, adds a federation.config.js, and updates build/serve targets. 

 
Step 3: Configure Federation 

3.1 host-app/federation.config.js 

const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config'); 
 
module.exports = withNativeFederation({ 
  shared: { 
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }), 
  }, 
  skip: [ 
    'rxjs/ajax', 
    'rxjs/fetch', 
    'rxjs/testing', 
    'rxjs/webSocket', 
  ], 
}); 
 

Explanation: 

singleton: true → Ensures only one instance of the shared library is loaded across host and remotes. 

strictVersion: true → Throws an error if the host and remote versions of a shared lib don’t match. 

requiredVersion: 'auto' → Automatically uses the version from your package.json as the required one. 

skip: [ ... ] → A list of packages that won’t be shared via Module Federation (each app will load its own copy instead). 

 
3.2 remote-app/federation.config.js 

// expose component/service/modules or multicomponent from remote app. 

const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config'); 
 
module.exports = withNativeFederation({ 
  name: 'remote-app', 
  exposes: { 
    './Component': './src/app/app.component.ts', 
  }, 
  shared: { 
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }), 
  }, 
  skip: [ 
    'rxjs/ajax', 
    'rxjs/fetch', 
    'rxjs/testing', 
    'rxjs/webSocket', 
  ], 
}); 
 

Explanation: 

Exposing ./Component mapped to app.component.ts assumes the remote’s AppComponent is the one you want to load in the host. 

Step 4: Manifest Configuration on host side 

host-app/Public/federation.manifest.json 

{ 
  "remote-app": "http://localhost:4201/remoteEntry.json" 
} 
// Note: Always check that remote app’s remoteEntry.json available. 
 

Step 5: Host: Placeholder & Dynamic Loading Service 

5.1 Template placeholder 

<div #remoteApp></div> 
 

5.2 Host component fields 

@ViewChild('remoteApp', { read: ViewContainerRef, static: true }) listContainer!: ViewContainerRef; 
private listComponentRef: ComponentRef<any> | null = null; 
 

5.3 Micro-frontend loading service 

import { Injectable } from '@angular/core'; 
import { loadRemoteModule } from '@angular-architects/native-federation'; 
 
@Injectable({ providedIn: 'root' }) 
export class MicroFrontendService { 
  async loadRemoteComponent(port: number, remoteName: string) { 
    return await loadRemoteModule({ 
      exposedModule: './Component', 
      remoteName: remoteName, 
      remoteEntry: `http://localhost:${port}/remoteEntry.json`, 
      fallback: 'unauthorized', 
    }); 
  } 
} 
 

Step 6: Host: Create & Destroy Remote Component 

async ngOnInit() { 
  try { 
    const listModule = await this.service.loadRemoteComponent(4201, 'remote-app'); 
    this.listContainer.clear(); 
    this.listComponentRef = this.listContainer.createComponent(listModule.AppComponent); 
    this.listComponentRef.changeDetectorRef.detectChanges(); 
  } catch (err) { 
    console.error('Failed to load remote component', err); 
  } 
} 
 
ngOnDestroy() { 
  if (this.listComponentRef) { 
    this.listComponentRef.destroy(); 
  } 
} 
