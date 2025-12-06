import { Component, ComponentRef, ViewChild, ViewContainerRef } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MicroFrontendService } from './services/micro-frontend.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'host-app';
  @ViewChild('remoteApp', { read: ViewContainerRef, static: true }) container!: ViewContainerRef;
  private containerRef: ComponentRef<any> | null = null;

  constructor(private service: MicroFrontendService) { }

  ngOnInit() {
    this.loadRemoteapp();
  }

  async loadRemoteapp() {
    try {
      const listModule = await this.service.loadRemoteComponent(4201, 'remote-app');
      this.container.clear();
      this.containerRef = this.container.createComponent(listModule.AppComponent);
      this.containerRef.changeDetectorRef.detectChanges();
    } catch (err) {
      console.error('Failed to load remote component', err);
    }
  }

  ngOnDestroy() {
    if (this.containerRef) {
      this.containerRef.destroy();
    }
  }
}
