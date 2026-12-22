const stylesheet = `
.sidestore-settings {
    --ss-surface: #fff;
    --ss-text: #192b3a;
    --ss-muted: #526471;
    --ss-border: #b7c5ce;
    --ss-accent: #1d645a;
    --ss-focus: #22786e;
    box-sizing: border-box;
    max-width: 46rem;
    padding: clamp(16px, 3vw, 36px);
}
.sidestore-settings h1 {
    margin: 0 0 6px;
    font-size: clamp(24px, 3vw, 30px);
    font-weight: 650;
    line-height: 1.2;
}
.sidestore-settings .ss-intro {
    margin: 0 0 20px;
    font-size: 15px;
    line-height: 1.5;
}
.sidestore-settings form {
    background: var(--ss-surface);
    color: var(--ss-text);
    border: 1px solid var(--ss-border);
    border-radius: 14px;
    padding: clamp(16px, 3vw, 24px);
}
.sidestore-settings .ss-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 36px;
    font-weight: 650;
}
.sidestore-settings .ss-toggle input {
    appearance: auto;
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    margin: 0;
    accent-color: var(--ss-accent);
}
.sidestore-settings .ss-fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: 20px;
    margin-top: 16px;
    padding-top: 20px;
    border-top: 1px solid var(--ss-border);
}
.sidestore-settings .ss-field {
    display: grid;
    gap: 6px;
    min-width: 0;
    font-size: 14px;
    font-weight: 600;
}
.sidestore-settings .ss-field input {
    box-sizing: border-box;
    width: 100%;
    min-height: 42px;
    padding: 8px 11px;
    border: 1px solid var(--ss-border);
    border-radius: 7px;
    background: var(--ss-surface);
    color: var(--ss-text);
    font: inherit;
    font-weight: 400;
}
.sidestore-settings input:focus-visible,
.sidestore-settings button:focus-visible {
    outline: 2px solid var(--ss-focus);
    outline-offset: 3px;
}
.sidestore-settings .ss-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    margin-top: 24px;
}
.sidestore-settings button {
    min-height: 42px;
    padding: 9px 16px;
    border: 0;
    border-radius: 8px;
    background: var(--ss-accent);
    color: #fff;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
}
.sidestore-settings button:not(:disabled):hover { filter: brightness(1.12); }
.sidestore-settings button:disabled { opacity: .6; cursor: default; }
.sidestore-settings .ss-message { margin: 0; color: var(--ss-muted); font-size: 14px; }
@media (prefers-color-scheme: dark) {
    .sidestore-settings {
        --ss-surface: #202b35;
        --ss-text: #edf3f6;
        --ss-muted: #b9c9d4;
        --ss-border: #586976;
        --ss-accent: #1d645a;
        --ss-focus: #83d9ca;
    }
}
`;

module.exports = {
    name: 'sidestoreloopback',

    data: function() {
        return {
            ready: false,
            busy: false,
            enabled: false,
            target: '',
            interfaces: '',
            message: 'Loading settings…'
        };
    },

    created: function() {
        this.$rpcRequest('call', ['sid', 'sidestoreloopback', 'get_config', {}])
            .then((config) => {
                this.enabled = config.enabled;
                this.target = config.target_ip;
                this.interfaces = config.interfaces.join(', ');
                this.ready = true;
                this.message = '';
            })
            .catch(() => {
                this.message = 'Could not load SideStore Loopback settings.';
            });
    },

    methods: {
        apply: function(event) {
            event.preventDefault();
            if (!this.ready || this.busy) return;

            const config = {
                enabled: this.enabled,
                target_ip: this.target.trim(),
                interfaces: this.interfaces.trim().split(/[\s,]+/).filter(Boolean)
            };
            this.busy = true;
            this.message = 'Applying settings…';
            this.$rpcRequest('call', ['sid', 'sidestoreloopback', 'set_config', config])
                .then((result) => {
                    this.message = result.applied ? 'Settings applied.' : result.message;
                })
                .catch(() => {
                    this.message = 'Could not apply settings. Check the IPv4 address and interface names.';
                })
                .finally(() => {
                    this.busy = false;
                });
        }
    },

    render: function(h) {
        const locked = !this.ready || this.busy;
        return h('section', { class: 'sidestore-settings' }, [
            h('style', stylesheet),
            h('h1', 'SideStore Loopback'),
            h('p', { class: 'ss-intro' }, 'Refresh SideStore apps while connected to this router’s Wi-Fi.'),
            h('form', { on: { submit: this.apply } }, [
                h('label', { class: 'ss-toggle' }, [
                    h('input', {
                        attrs: { type: 'checkbox', disabled: locked },
                        domProps: { checked: this.enabled },
                        on: { change: (event) => { this.enabled = event.target.checked; } }
                    }), 'Enable loopback'
                ]),
                h('div', { class: 'ss-fields' }, [
                    h('label', { class: 'ss-field' }, ['Target IPv4 address', h('input', {
                        attrs: { required: true, maxlength: 15, placeholder: '10.7.0.1', disabled: locked,
                            spellcheck: 'false', autocapitalize: 'none' },
                        domProps: { value: this.target },
                        on: { input: (event) => { this.target = event.target.value; } }
                    })]),
                    h('label', { class: 'ss-field' }, ['Interfaces (comma-separated)', h('input', {
                        attrs: { required: true, maxlength: 320, placeholder: 'br-lan, wg0', disabled: locked,
                            spellcheck: 'false', autocapitalize: 'none' },
                        domProps: { value: this.interfaces },
                        on: { input: (event) => { this.interfaces = event.target.value; } }
                    })])
                ]),
                h('div', { class: 'ss-actions' }, [
                    h('button', { attrs: { type: 'submit', disabled: locked } }, 'Save & Apply'),
                    h('p', { class: 'ss-message', attrs: { role: 'status' } }, this.message)
                ])
            ])
        ]);
    }
};
