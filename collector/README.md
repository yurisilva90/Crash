# Coletor local de histórico — Crash

A extensão captura dados públicos do histórico do BC.Game Crash: ID, multiplicador e hash SHA-256 completa. O Chrome envia os dados ao receptor local do VPS (127.0.0.1:8765); o sincronizador existente envia os resultados ao Supabase.

## Instalação / atualização no VPS

1. Atualize a pasta collector com a versão atual do repositório.
2. Abra chrome://extensions no Chrome do VPS.
3. Clique em Atualizar na extensão Crash History Collector (ou recarregue a extensão).
4. Abra https://bc.app/game/crash e mantenha a aba aberta.

O manifesto aceita tanto bc.app quanto bc.game. O watchdog agora abre bc.app/game/crash quando precisa recuperar o histórico.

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
