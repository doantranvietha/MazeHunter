# Maze Hunter - Function Docstring Summary

Tài liệu này tóm tắt nhanh các module, class và hàm chính trong project Maze Hunter theo dạng: **thành phần nào làm gì**.

## Tổng Quan Project

| Thành phần | Làm gì |
| --- | --- |
| Maze Hunter | Game sinh tồn trong mê cung, nơi người chơi tìm EXIT, né enemy, dùng item và bom để vượt qua từng round. |
| SvelteKit | Xây dựng giao diện, routing, API và server-side leaderboard. |
| TypeScript | Định nghĩa kiểu dữ liệu, logic game, thuật toán và trạng thái runtime. |
| HTML Canvas | Render bản đồ, player, enemy, item, fog of war, hiệu ứng và debug overlay. |
| SQLite | Lưu người chơi, điểm số và leaderboard. |

## Algorithms

| Hàm / Class | Làm gì |
| --- | --- |
| `bfs()` | Tìm đường ngắn nhất trên grid không trọng số, dùng cho enemy kiểu Ghost. |
| `maxDistanceBfs()` | Tìm ô xa nhất hoặc khoảng cách lớn nhất từ một điểm bằng BFS. |
| `dfs()` | Duyệt sâu trên grid, dùng cho enemy có hành vi khó đoán hoặc kiểm tra đường đi theo nhánh. |
| `dijkstra()` | Tìm đường tối ưu trên grid có trọng số địa hình, dùng cho enemy kiểu Heavy. |
| `astar()` | Tìm đường bằng A* với heuristic Manhattan, dùng cho enemy kiểu Hunter truy đuổi hiệu quả. |
| `DSU` | Quản lý các tập hợp rời nhau bằng Union-Find. |
| `buildGridDSU()` | Tạo DSU từ grid để hỗ trợ kiểm tra liên thông. |
| `isWallSafe()` | Kiểm tra việc phá một bức tường có an toàn với cấu trúc mê cung hay không. |

## Core Types

| Kiểu / Enum | Làm gì |
| --- | --- |
| `CellType` | Mô tả loại ô trong bản đồ như floor, wall, exit, mud, ice, crack, ladder. |
| `AlgoType` | Xác định thuật toán điều khiển enemy như BFS, DFS, Dijkstra hoặc A*. |
| `GamePhase` | Mô tả trạng thái game như menu, playing, paused, game over. |
| `Direction` | Biểu diễn hướng di chuyển của player. |
| `EnemyMode` | Mô tả trạng thái hành vi enemy như pursue, flee hoặc confused. |
| `EnemyTrait` | Mô tả trait đặc biệt của enemy như fast, heavy, hunter, scout, elite, boss. |
| `Pos` | Lưu tọa độ `x`, `y` trên grid. |
| `Grid` | Biểu diễn bản đồ bằng ma trận `CellType[][]`. |
| `AlgoResult` | Lưu kết quả thuật toán gồm path, visited nodes và thông tin debug. |
| `TimedEvent` | Mô tả sự kiện map kích hoạt theo thời gian. |
| `AoeEvent` | Mô tả vùng cảnh báo/nổ diện rộng trên bản đồ. |
| `SessionLogEntry` | Lưu một dòng log hiển thị trong HUD theo thời gian thực. |
| `GameState` | Lưu toàn bộ trạng thái hiện tại của game. |
| `Settings` | Lưu thiết lập âm thanh, visual và gameplay. |

## Core Graph Helpers

| Hàm | Làm gì |
| --- | --- |
| `getCost()` | Trả về chi phí di chuyển của một loại ô. |
| `getCostForTrait()` | Trả về chi phí di chuyển có xét trait của enemy. |
| `isPassable()` | Kiểm tra một ô có thể đi qua hay không. |
| `isPassableForTrait()` | Kiểm tra khả năng đi qua ô theo trait enemy. |
| `posToId()` | Chuyển tọa độ grid thành id số nguyên. |
| `idToPos()` | Chuyển id số nguyên về tọa độ grid. |
| `posEqual()` | So sánh hai vị trí có trùng nhau không. |
| `crackKey()` | Tạo key chuỗi cho ô nứt hoặc ô cần lưu bằng map. |
| `getLadderEdges()` | Tạo cạnh đặc biệt cho các ladder object. |
| `getNeighbors()` | Lấy các ô hàng xóm hợp lệ có trọng số. |
| `getNeighborsForTrait()` | Lấy neighbor có xét trait của enemy. |
| `getUnweightedNeighbors()` | Lấy neighbor không trọng số cho BFS/DFS. |
| `getUnweightedNeighborsForTrait()` | Lấy neighbor không trọng số có xét trait enemy. |
| `manhattan()` | Tính khoảng cách Manhattan cho A*. |
| `findCells()` | Tìm tất cả ô thuộc một `CellType` cụ thể. |
| `findWalkable()` | Tìm tất cả ô có thể đi trên grid. |

## Maze And Map Themes

| Hàm / Object | Làm gì |
| --- | --- |
| `generateMaze()` | Sinh mê cung, đặt player start, exit, item, địa hình, ladder và object theo round/biome. |
| `generateLadders()` | Sinh các ladder hoặc tuyến di chuyển đặc biệt trong bản đồ. |
| `MAP_THEMES` | Lưu cấu hình biome như Data Jungle, Cooling Sea và Lava Core. |
| `resolveTheme()` | Chọn theme bản đồ hiện tại, bao gồm xử lý chế độ shuffle. |

## Player Entity

| Hàm | Làm gì |
| --- | --- |
| `createPlayer()` | Tạo trạng thái ban đầu cho player tại vị trí start. |
| `activatePowerUp()` | Kích hoạt trạng thái power-up cho player. |
| `activateFreeze()` | Kích hoạt hiệu ứng freeze hỗ trợ player chống enemy. |
| `updatePlayer()` | Cập nhật thời lượng hiệu ứng còn lại của player theo thời gian. |
| `movePlayer()` | Di chuyển player theo hướng input nếu ô đích hợp lệ. |
| `dirToDelta()` | Chuyển hướng di chuyển thành vector tọa độ. |

## Enemy Entity

| Hàm / Constant | Làm gì |
| --- | --- |
| `ENEMY_COLORS` | Lưu màu đại diện cho từng loại enemy theo thuật toán. |
| `ENEMY_NAMES` | Lưu tên hiển thị của enemy theo thuật toán. |
| `TRAIT_COLORS` | Lưu màu phụ cho trait enemy. |
| `createEnemy()` | Tạo enemy mới với thuật toán, trait, vị trí và tốc độ tương ứng. |
| `resetEnemyCounter()` | Reset bộ đếm id enemy khi bắt đầu session mới. |
| `baseIntervalForTrait()` | Tính tốc độ di chuyển gốc dựa trên trait. |
| `terrainSlowForTrait()` | Tính mức làm chậm do địa hình và trait. |
| `updateEnemy()` | Cập nhật enemy, chọn path bằng thuật toán và di chuyển theo player. |
| `setFleeMode()` | Chuyển enemy sang trạng thái bỏ chạy. |
| `setPursueMode()` | Chuyển enemy sang trạng thái truy đuổi. |
| `setConfusedMode()` | Làm enemy bị rối trong một khoảng thời gian. |
| `slowEnemy()` | Làm chậm enemy tạm thời. |
| `scaleEnemySpeed()` | Điều chỉnh tốc độ enemy theo hệ số. |

## Game Systems

| Hàm / Class | Làm gì |
| --- | --- |
| `GameLoop` | Điều khiển vòng lặp chính: input, update entity, collision, timer, event, log và render. |
| `Renderer` | Vẽ toàn bộ game lên canvas, gồm map, fog, player, enemy, item, HUD overlay và debug. |
| `InputHandler` | Theo dõi phím bấm và chuyển thành action trong game. |
| `Action` | Enum mô tả hành động input như move, bomb, pause hoặc debug. |
| `buildWave()` | Tạo cấu hình enemy và độ khó cho round hiện tại. |
| `getRoundLives()` | Tính số mạng khởi đầu theo round. |
| `getRoundBombs()` | Tính số bomb khởi đầu theo round. |
| `getWaveTimeLimit()` | Tính giới hạn thời gian của round. |
| `calcWaveScore()` | Tính điểm thưởng khi hoàn thành round. |
| `getRoundIntro()` | Tạo tiêu đề intro cho round. |
| `buildTimedEvents()` | Tạo danh sách sự kiện map theo round. |
| `applyTimedEvent()` | Áp dụng hiệu ứng của một timed event lên game state. |

## AOE And Map Events

| Hàm / Constant | Làm gì |
| --- | --- |
| `AOE_SPAWN_INTERVAL_MS` | Quy định chu kỳ sinh sự kiện AoE. |
| `AOE_WARNING_MS` | Quy định thời gian cảnh báo trước khi AoE kích hoạt. |
| `AOE_FLASH_MS` | Quy định thời gian hiệu ứng nổ còn hiển thị. |
| `getBlastCells()` | Tính các ô nằm trong vùng ảnh hưởng của AoE. |
| `isInBlast()` | Kiểm tra một vị trí có nằm trong vùng nổ không. |
| `spawnAoeEvent()` | Sinh một AoE event mới trên bản đồ. |
| `applyDetonation()` | Áp dụng sát thương/hiệu ứng khi AoE phát nổ. |
| `tickAoeEvents()` | Cập nhật vòng đời của các AoE event theo thời gian. |

## Stores

| Store / Hàm | Làm gì |
| --- | --- |
| `gameState` | Svelte store lưu trạng thái game hiện tại. |
| `resetGameState()` | Reset game state về trạng thái ban đầu. |
| `settings` | Svelte store lưu thiết lập âm thanh, visual và gameplay. |
| `sessionConfig` | Lưu cấu hình session như tên người chơi, độ khó hoặc lựa chọn map. |

## Server And Database

| Hàm / Route | Làm gì |
| --- | --- |
| `db` | Kết nối SQLite dùng cho user, score và leaderboard. |
| `sanitizePlayerName()` | Làm sạch tên người chơi trước khi lưu. |
| `upsertUser()` | Tạo mới hoặc cập nhật người chơi trong database. |
| `insertScore()` | Lưu điểm số sau khi game kết thúc. |
| `getLeaderboard()` | Lấy danh sách điểm cao từ database. |
| `POST /api/players` | Nhận và lưu thông tin người chơi. |
| `POST /api/scores` | Nhận điểm số sau trận đấu và ghi vào database. |
| `GET /api/leaderboard` | Trả về leaderboard cho frontend. |
| `load()` trong leaderboard page | Load dữ liệu leaderboard khi mở trang xếp hạng. |

## UI Components

| Component | Làm gì |
| --- | --- |
| `HeroSection.svelte` | Hiển thị phần đầu landing page với tiêu đề Maze Hunter. |
| `LandingHeader.svelte` | Hiển thị header và các điều khiển landing/settings. |
| `MainMenuSection.svelte` | Trình bày các lựa chọn chính của main menu trên landing page. |
| `FeaturesSection.svelte` | Trình bày các cơ chế cốt lõi của game. |
| `GameCanvas.svelte` | Gắn canvas và kết nối renderer/game loop với giao diện. |
| `HUD.svelte` | Hiển thị score, round, life, bomb, timer và session log. |
| `InstructionsModal.svelte` | Hiển thị hướng dẫn chơi, object từng map, enemy algorithm, control và item. |
| `GameOverScreen.svelte` | Hiển thị kết quả khi người chơi thua và cho phép lưu điểm. |
| `FieldManualModal.svelte` | Hiển thị field manual ở landing/main menu. |

## Runtime Flow

| Bước | Làm gì |
| --- | --- |
| Start game | Khởi tạo `GameState`, sinh maze, tạo player, tạo enemy và reset timer. |
| Player input | `InputHandler` đọc phím và chuyển thành action. |
| Player update | `movePlayer()` cập nhật vị trí và xử lý item/object. |
| Enemy update | `updateEnemy()` chọn thuật toán phù hợp rồi di chuyển enemy. |
| Event update | Timed events và AoE events được tick theo thời gian thực. |
| Collision check | Game kiểm tra va chạm player-enemy, exit, item, bomb và map hazards. |
| Session log | Các sự kiện quan trọng được ghi vào `sessionLogs`. |
| Render | `Renderer` vẽ lại canvas theo trạng thái mới nhất. |
| End round/game | Game tính điểm, chuyển round hoặc hiển thị game over. |
