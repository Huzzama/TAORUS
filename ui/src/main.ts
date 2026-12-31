// For the first page, messages and settings. Other typefaces come with the interface that uses them.
import '@fontsource-variable/figtree';
import '@fontsource-variable/hanken-grotesk';
import './base.css';
import { mount } from 'svelte';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app')! });
