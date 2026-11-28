# Coletor local de histórico — Crash

A extensão captura dados públicos do histórico do BC.Game Crash: ID, multiplicador e hash SHA-256 completa. O Chrome envia os dados ao receptor local do VPS (127.0.0.1:8765); o sincronizador existente envia os resultados ao Supabase.

## Atualizar o VPS

No PowerShell, na pasta raiz do clone Git do repositório, execute:

    powershell -ExecutionPolicy Bypass -File .\collector\update-vps.ps1

O script executa git pull, reinicia o receptor e o sincronizador e abre chrome://extensions. Clique em Recarregar na extensão Crash History Collector e depois atualize a aba do jogo.

Se o repositório estiver em outra pasta, execute o script usando o caminho completo.

## Fluxo automático

1. A extensão verifica o DOM do histórico a cada 2,5 segundos e extrai as hashes de 64 caracteres.
2. O receptor local arquiva as hashes em data/crash-hashes-AAAA-MM-DD.jsonl, sem duplicar IDs.
3. O sincronizador existente (live-sync.ps1, intervalo padrão de 2 segundos) envia os lotes ao endpoint crash-ingest do Supabase.
4. A Edge Function valida a cadeia SHA-256 contra a última rodada confiável, recalcula o multiplicador usando o salt armazenado e só então grava/atualiza as linhas em public.crash_rounds.

## Verificação

- Receptor local: http://127.0.0.1:8765/health
- Status de sincronização: data/supabase-live-sync-status.json
- IDs de hashes arquivadas: data/hash-round-ids.txt
- IDs de hashes sincronizadas: data/hash-supabase-synced-ids.txt

O campo captured_at é o momento em que a coleta ocorreu, não o horário oficial da rodada, que não é fornecido pela tabela pública.

## Limitações

- O Chrome e a aba do Crash precisam permanecer abertos no VPS.
- Se o BC.Game apresentar hCaptcha ou bloquear o histórico, a captura pausa até a tabela voltar a ficar disponível.
- O coletor não faz login, não aposta e não interage com controles de aposta.
