import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./e2e',timeout:120000,workers:1,use:{baseURL:'http://127.0.0.1:3000',screenshot:'only-on-failure',trace:'retain-on-failure'},webServer:{command:'npm run dev -- --hostname 127.0.0.1',url:'http://127.0.0.1:3000',reuseExistingServer:false,timeout:120000}});
