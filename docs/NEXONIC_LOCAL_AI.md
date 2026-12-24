# Local AI with Ollama

STARK AI can run its assistants on a model on your own computer, using [Ollama](https://ollama.com). No cloud key is needed. Available since version 2.3.0.

## Set it up

1. Install Ollama, start it and download a model, for example `ollama pull qwen3:0.6b`.
2. Open STARK AI. In the first-run setup choose **Ollama**, enter the model's name and press **Test connection**.
3. Later, open **Models** to choose a model for each assistant or to download another one.

Running from source? Set these in `.env`:

```bash
STARK_DEFAULT_PROVIDER=ollama
STARK_OLLAMA_URL=http://127.0.0.1:11434
STARK_OLLAMA_MODEL=qwen3:0.6b   # any model you have installed
```

The Docker setup cannot use Ollama on your computer: STARK AI only talks to Ollama on the same machine, and a container counts as a separate one.

## Choosing and downloading models

- **Models** lists what is installed. Your choice per assistant is kept after a restart.
- A download starts only after you confirm the licence. You see its progress and can cancel it. It has a size budget and a time limit, and one download runs at a time.
- A cancelled download may leave partial files in Ollama's own cache. Starting it again reuses them.
- Agents cannot download or switch models themselves.
- Some models cannot use tools. STARK AI tells you when a task needs a model that can.

Small models answer quickly but make more mistakes. Use the largest one your computer runs comfortably.

## Privacy

- Requests go only to a local address (`127.0.0.1` or `::1`). Proxies and redirects are off, and cloud models offered through Ollama are refused.
- **Cloud fallback is off.** You can turn it on for one assistant at a time. If the local model fails, the conversation then goes to the free OpenRouter model you selected. Stopping a task or pressing E-STOP prevents this.
- Ollama is a separate program with its own settings. Turn off its cloud features there if you want everything to stay local.
- Posting, web research and voice still use the internet.

## If something does not work

| What you see | What to do |
| --- | --- |
| No connection | Check that Ollama is running and that the address in STARK AI matches it. |
| No models listed | Download one in **Models**, or with `ollama pull`. |
| The model cannot use tools | Choose another model for that assistant. |

## How it is tested

`scripts/test_local_ollama.py` starts a temporary Ollama with cloud features off, downloads Qwen3 0.6B (Apache-2.0), and checks a real text answer and a real tool call. It was run on an Apple M5, and CI runs it on Windows with the official Ollama 0.40.15. That small model is only for testing, not a recommendation.
