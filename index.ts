import { registerRootComponent } from "expo";

import App from "./App";
import { setupPlayback } from "./src/playback/player";

setupPlayback();
registerRootComponent(App);
