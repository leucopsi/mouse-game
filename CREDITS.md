# Credits and licences

What Seven Seeds is made of, where it comes from and on what terms. Checked on 2026-12-31. The section
"Not verified" at the end lists what could not be confirmed.

## Made for this game

Story, narrator lines, code, the animals, the cage and its furniture (`game/public/assets/chars`,
`game/public/assets/custom`), sound effects and the score. The models are built by the scripts in
`pipeline/blender`, the effects are synthesised in the browser, and the score is played from the samples below.

## Orchestra samples

`game/public/assets/music`: notes from **VSCO 2 Community Edition** by Versilian Studios, recorded by Sam Gossner
and Simon Dalzell, sample cutting by Elan Hickler / Soundemote. Trimmed, levelled and encoded by
`pipeline/audio/samples.mjs`.
Licence: CC0 1.0. Verified in the `LICENSE` file of <https://github.com/sgossner/VSCO-2-CE>.

## The clock's voice

`game/public/assets/voice`: computer speech, recorded offline with **ZONOS3-Mini** by Zyphra, using the model's
own default voice "Rupert" (`pipeline/audio/voice.mjs`), then filtered. No model runs in the game.

- Program: MIT, verified in the `LICENSE` file of the local copy.
- Weights: marked Apache-2.0 on <https://huggingface.co/Zyphra/ZONOS3-Mini>.
- Voice "Rupert": see "Not verified".

## Lettering

| Font | Copyright | Licence | Verified in |
|---|---|---|---|
| IM Fell English, regular and italic | 2010 Igino Marini | SIL Open Font License 1.1 | `game/public/fonts/OFL-IMFellEnglish.txt` |
| Mali, medium and bold | 2018 The Mali Project Authors (Cadson Demak) | SIL Open Font License 1.1 | `game/public/fonts/OFL-Mali.txt` |

The licence texts must stay beside the font files wherever the game is published.

## Software in the shipped game

| Part | Copyright | Licence | Verified in |
|---|---|---|---|
| three.js 0.188.0 | 2010-2026 three.js authors | MIT | `LICENSE` in its package |
| Rapier 0.21.0 (`@dimforge/rapier3d-compat`) | Dimforge | Apache-2.0 | `LICENSE` in its package |
| meshoptimizer 1.3 decoder, as part of three.js | 2016-2026 Arseny Kapoulkine | MIT | notice in the file |
| Basis Universal transcoder (`game/public/basis`) | Binomial LLC | Apache-2.0 | `README.md` beside it and the `LICENSE` of <https://github.com/BinomialLLC/basis_universal> |

## Furniture, food and surfaces: Poly Haven

`game/public/assets/props` and `game/public/assets/tex`, from <https://polyhaven.com>, resized and compressed by
`pipeline/optimise.mjs`. Licence: CC0 1.0, verified on <https://polyhaven.com/license> ("Our assets are all licensed as CC0").
CC0 asks for no credit; the artists are named because the rooms are theirs. Names and artists come from
Poly Haven's public asset list.

### Models (140)

- [Alarm Clock 01](https://polyhaven.com/a/alarm_clock_01): Yann Kervran, James Ray Cock
- [Anthurium Botany 01](https://polyhaven.com/a/anthurium_botany_01): Rob Tuytel, Rico Cilliers
- [Antique Ceramic Vase 01](https://polyhaven.com/a/antique_ceramic_vase_01): James Ray Cock
- [Arm Chair 01](https://polyhaven.com/a/ArmChair_01): Kirill Sannikov
- [Bananas](https://polyhaven.com/a/bananas): Alexander Shulha
- [Baseball 01](https://polyhaven.com/a/baseball_01): Rico Cilliers
- [Binder Notebook](https://polyhaven.com/a/binder_notebook): DaDrood
- [Book Encyclopedia Set 01](https://polyhaven.com/a/book_encyclopedia_set_01): John Malcolm
- [Boombox](https://polyhaven.com/a/boombox): Thomas Paul Mouilleron
- [Brass Candleholders](https://polyhaven.com/a/brass_candleholders): Tina
- [Brass Goblets](https://polyhaven.com/a/brass_goblets): Tina
- [Brass Pan 01](https://polyhaven.com/a/brass_pan_01): Rico Cilliers
- [Brass Pot 01](https://polyhaven.com/a/brass_pot_01): Rico Cilliers
- [Brass Pot 02](https://polyhaven.com/a/brass_pot_02): Rico Cilliers
- [Calathea Orbifolia 01](https://polyhaven.com/a/calathea_orbifolia_01): Rob Tuytel, Rico Cilliers
- [Camera 01](https://polyhaven.com/a/Camera_01): Rajil Jose Macatangay
- [Cardboard Box 01](https://polyhaven.com/a/cardboard_box_01): Rahul Chaudhary
- [Carrot Cake](https://polyhaven.com/a/carrot_cake): Greg Zaal, James Ray Cock
- [Carved Wooden Elephant](https://polyhaven.com/a/carved_wooden_elephant): Greg Zaal
- [Cassette Player](https://polyhaven.com/a/cassette_player): Oday Abuzaeed
- [Ceramic Vase 01](https://polyhaven.com/a/ceramic_vase_01): James Ray Cock
- [Ceramic Vase 02](https://polyhaven.com/a/ceramic_vase_02): James Ray Cock
- [Ceramic Vase 03](https://polyhaven.com/a/ceramic_vase_03): James Ray Cock
- [Ceramic Vase 04](https://polyhaven.com/a/ceramic_vase_04): James Ray Cock
- [CheeseBox_01](https://polyhaven.com/a/CheeseBox_01): Gabriel Radić
- [Chess Set](https://polyhaven.com/a/chess_set): Riley Queen
- [Chinese Screen Panels](https://polyhaven.com/a/chinese_screen_panels): Kirill Sannikov
- [Classic Console 01](https://polyhaven.com/a/ClassicConsole_01): Kirill Sannikov
- [Coffee Table 01](https://polyhaven.com/a/CoffeeTable_01): Fernando Quinn
- [Compost Bag 02](https://polyhaven.com/a/compost_bag_02): Satyaki Mandal
- [Croissant](https://polyhaven.com/a/croissant): Greg Zaal, Dario Barresi
- [Dandelion 01](https://polyhaven.com/a/dandelion_01): Rob Tuytel, Rico Cilliers
- [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01): Yann Kervran, Kuutti Siitonen
- [Dining Table](https://polyhaven.com/a/dining_table): Aron Łyczek
- [Dustpan](https://polyhaven.com/a/dustpan): Balen
- [Dutch Ship Medium](https://polyhaven.com/a/dutch_ship_medium): James Ray Cock, Rico Cilliers, Nicolò Zubbini
- [Electric Stove](https://polyhaven.com/a/electric_stove): Kuutti Siitonen
- [Fancy Picture Frame 01](https://polyhaven.com/a/fancy_picture_frame_01): Rob Tuytel, Rico Cilliers
- [Fancy Picture Frame 02](https://polyhaven.com/a/fancy_picture_frame_02): Rob Tuytel, Rico Cilliers
- [Fern 02](https://polyhaven.com/a/fern_02): Rob Tuytel, Rico Cilliers
- [Food Apple 01](https://polyhaven.com/a/food_apple_01): Oliver Harries
- [Food Ginger 01](https://polyhaven.com/a/food_ginger_01): Oliver Harries
- [Pears Asian 01](https://polyhaven.com/a/food_pears_asian_01): Amal Kumar
- [Food Pomegranate 01](https://polyhaven.com/a/food_pomegranate_01): Oliver Harries
- [Football](https://polyhaven.com/a/football): Amal Kumar
- [Gamepad](https://polyhaven.com/a/gamepad): Josh Dean
- [Garden Gloves 01](https://polyhaven.com/a/garden_gloves_01): Satyaki Mandal
- [Garden Gnome](https://polyhaven.com/a/garden_gnome): Bhargav Kubal
- [Gothic Statue](https://polyhaven.com/a/gothic_statue): Benny Weimer
- [Gothic Cabinet 01](https://polyhaven.com/a/GothicCabinet_01): Kirill Sannikov
- [Hanging Picture Frame 01](https://polyhaven.com/a/hanging_picture_frame_01): James Ray Cock
- [Hanging Picture Frame 02](https://polyhaven.com/a/hanging_picture_frame_02): James Ray Cock
- [Horse Statue 01](https://polyhaven.com/a/horse_statue_01): Rico Cilliers
- [Jug 01](https://polyhaven.com/a/jug_01): Kuutti Siitonen
- [Lantern 01](https://polyhaven.com/a/Lantern_01): Rajil Jose Macatangay
- [Lemon](https://polyhaven.com/a/lemon): Kuutti Siitonen
- [Magnifying Glass 01](https://polyhaven.com/a/magnifying_glass_01): Nazar Borodavka
- [Mantel Clock 01](https://polyhaven.com/a/mantel_clock_01): Yann Kervran, Rico Cilliers
- [Marble Bust 01](https://polyhaven.com/a/marble_bust_01): Rico Cilliers
- [Measuring Tape 01](https://polyhaven.com/a/measuring_tape_01): Kuutti Siitonen
- [Metal Jug](https://polyhaven.com/a/metal_jug): Anzor Lezhava
- [Modern Ceiling Lamp 01](https://polyhaven.com/a/modern_ceiling_lamp_01): James Ray Cock
- [Modern Wooden Cabinet](https://polyhaven.com/a/modern_wooden_cabinet): Patrik Pangerl
- [Moss 01](https://polyhaven.com/a/moss_01): Rob Tuytel
- [Mousetrap](https://polyhaven.com/a/mousetrap): GreenPixel
- [Old Bed Frame](https://polyhaven.com/a/old_bed_frame): Luca B
- [Ornate Mirror 01](https://polyhaven.com/a/ornate_mirror_01): James Ray Cock
- [Ottoman 01](https://polyhaven.com/a/Ottoman_01): Caspian Fortune
- [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench): Kirill Sannikov
- [Painted Wooden Cabinet](https://polyhaven.com/a/painted_wooden_cabinet): Kirill Sannikov
- [Painted Wooden Cabinet 02](https://polyhaven.com/a/painted_wooden_cabinet_02): Kirill Sannikov
- [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01): Kuutti Siitonen
- [Painted Wooden Chair 02](https://polyhaven.com/a/painted_wooden_chair_02): Kirill Sannikov
- [Painted Wooden Nightstand](https://polyhaven.com/a/painted_wooden_nightstand): Kirill Sannikov
- [Painted Wooden Shelves](https://polyhaven.com/a/painted_wooden_shelves): Kirill Sannikov
- [Painted Wooden Stool](https://polyhaven.com/a/painted_wooden_stool): Kirill Sannikov
- [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant): Amal Kumar
- [Planter Box 01](https://polyhaven.com/a/planter_box_01): James Ray Cock
- [Planter Box 02](https://polyhaven.com/a/planter_box_02): James Ray Cock
- [Planter Box 03](https://polyhaven.com/a/planter_box_03): James Ray Cock
- [Planter Pot Clay](https://polyhaven.com/a/planter_pot_clay): Amal Kumar
- [Plastic Broom](https://polyhaven.com/a/plastic_broom): L
- [Plastic Thermos](https://polyhaven.com/a/plastic_thermos): PierreB3D
- [Postcard Set 01](https://polyhaven.com/a/postcard_set_01): James Ray Cock, Jurita Burger
- [Pot Enamel 01](https://polyhaven.com/a/pot_enamel_01): Kuutti Siitonen
- [Potted Plant 01](https://polyhaven.com/a/potted_plant_01): Rico Cilliers
- [Potted Plant 02](https://polyhaven.com/a/potted_plant_02): Rico Cilliers
- [Potted Plant 04](https://polyhaven.com/a/potted_plant_04): James Ray Cock
- [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01): Kless Gyzen
- [Rockingchair 01](https://polyhaven.com/a/Rockingchair_01): Jorge Camacho
- [Round Spectacles](https://polyhaven.com/a/round_spectacles): Sean Buckley
- [Round Wooden Table 01](https://polyhaven.com/a/round_wooden_table_01): Ulan Cabanilla
- [Rubber Boots](https://polyhaven.com/a/rubber_boots): L
- [Rubber Duck Toy](https://polyhaven.com/a/rubber_duck_toy): Plat251
- [Russian Food Cans 01](https://polyhaven.com/a/russian_food_cans_01): Kosan Aziz
- [Rusted Spade 01](https://polyhaven.com/a/rusted_spade_01): Blemonade
- [Scandinavian Masonry Heater](https://polyhaven.com/a/scandinavian_masonry_heater): Kuutti Siitonen
- [School Desk 01](https://polyhaven.com/a/SchoolDesk_01): Ethan Place
- [Seedling Tray 01](https://polyhaven.com/a/seeding_tray_01): Satyaki Mandal
- [Side Table Tall 01](https://polyhaven.com/a/side_table_tall_01): James Ray Cock
- [Sofa 03](https://polyhaven.com/a/sofa_03): Fran Calvente
- [Spinning Wheel 01](https://polyhaven.com/a/spinning_wheel_01): Sofia Pahaoja
- [Standing Picture Frame 01](https://polyhaven.com/a/standing_picture_frame_01): James Ray Cock
- [Stationery Supplies](https://polyhaven.com/a/stationery_supplies): Mateusz Sadek
- [Strawberry Chocolate Cake](https://polyhaven.com/a/strawberry_chocolate_cake): Kuutti Siitonen
- [Sweet Potato](https://polyhaven.com/a/sweet_potato): Jan Martens
- [Tea Set 01](https://polyhaven.com/a/tea_set_01): James Ray Cock, Rico Cilliers, Jurita Burger
- [Television 01](https://polyhaven.com/a/Television_01): Gabriel Radić
- [Throw Pillows 01](https://polyhaven.com/a/throw_pillows_01): Serhii Khromov
- [Treasure Chest](https://polyhaven.com/a/treasure_chest): Rico Cilliers
- [Trowel 01](https://polyhaven.com/a/trowel_01): Satyaki Mandal
- [Ukulele 01](https://polyhaven.com/a/Ukulele_01): Joseph Burgan
- [Vintage Cabinet 01](https://polyhaven.com/a/vintage_cabinet_01): Rico Cilliers
- [Vintage Electric Kettle](https://polyhaven.com/a/vintage_electric_kettle): SV Garip
- [Vintage Grandfather Clock 01](https://polyhaven.com/a/vintage_grandfather_clock_01): Yann Kervran, James Ray Cock
- [Vintage Microwave](https://polyhaven.com/a/vintage_microwave): Adam Nekola
- [Vintage Oil Lamp](https://polyhaven.com/a/vintage_oil_lamp): Monsta3D
- [Vintage Pocket Watch](https://polyhaven.com/a/vintage_pocket_watch): Tal Swicegood
- [Vintage Suitcase](https://polyhaven.com/a/vintage_suitcase): Maximilian Schuster
- [Vintage Telephone Wall Clock](https://polyhaven.com/a/vintage_telephone_wall_clock): Adrian C
- [Vintage Wooden Drawer 01](https://polyhaven.com/a/vintage_wooden_drawer_01): James Ray Cock
- [Wall Clock](https://polyhaven.com/a/wall_clock): PierreB3D
- [Watering Can Metal 01](https://polyhaven.com/a/watering_can_metal_01): Charles Nderitu
- [Wicker Basket 01](https://polyhaven.com/a/wicker_basket_01): Kuutti Siitonen
- [Wicker Basket 02](https://polyhaven.com/a/wicker_basket_02): Kuutti Siitonen
- [Wine Bottles 01](https://polyhaven.com/a/wine_bottles_01): Rico Cilliers, Jurita Burger
- [Wooden Bookshelf Worn](https://polyhaven.com/a/wooden_bookshelf_worn): Ulan Cabanilla
- [Wooden Bowl 01](https://polyhaven.com/a/wooden_bowl_01): Oliver Harries
- [Wooden Bowl 02](https://polyhaven.com/a/wooden_bowl_02): Kuutti Siitonen
- [Wooden Bucket 01](https://polyhaven.com/a/wooden_bucket_01): James Ray Cock
- [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01): James Ray Cock
- [Wooden Crate 02](https://polyhaven.com/a/wooden_crate_02): James Ray Cock, Jurita Burger
- [Wooden Cutting Board](https://polyhaven.com/a/wooden_cutting_board): Kuutti Siitonen
- [Wooden Ladder](https://polyhaven.com/a/wooden_ladder): Miroslav Turura
- [Wooden Lantern 01](https://polyhaven.com/a/wooden_lantern_01): James Ray Cock
- [Wooden Spoon](https://polyhaven.com/a/wooden_spoon): Ronnie Barter
- [Wooden Stool 01](https://polyhaven.com/a/wooden_stool_01): Kuutti Siitonen
- [Wooden Table 02](https://polyhaven.com/a/wooden_table_02): Serhii Khromov
- [Wooden Table 01](https://polyhaven.com/a/WoodenTable_01): Ethan Place
- [Yellow Onion](https://polyhaven.com/a/yellow_onion): Kuutti Siitonen

### Surfaces (26)

- [Beige Wall 001](https://polyhaven.com/a/beige_wall_001): Dimitrios Savva, Rico Cilliers
- [Black Walnut Veneer 01](https://polyhaven.com/a/black_walnut_veneer_01): Jenelle van Heerden
- [Curly Teddy Natural](https://polyhaven.com/a/curly_teddy_natural): colormass, Rico Cilliers
- [Dark Paneled Wood](https://polyhaven.com/a/dark_paneled_wood): Dimitrios Savva
- [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood): Rob Tuytel
- [Floor Tiles 06](https://polyhaven.com/a/floor_tiles_06): Rob Tuytel
- [Floral Jacquard](https://polyhaven.com/a/floral_jacquard): colormass, Rico Cilliers
- [Gingham Check](https://polyhaven.com/a/gingham_check): colormass, Rico Cilliers
- [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet): Jenelle van Heerden, Sergej Majboroda
- [Marble 01](https://polyhaven.com/a/marble_01): Rob Tuytel
- [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01): Jenelle van Heerden
- [Old Wooden Floor 01](https://polyhaven.com/a/old_wooden_floor_01): Charlotte Baglioni, Dario Barresi
- [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall): Amal Kumar
- [Quatrefoil Jacquard Fabric](https://polyhaven.com/a/quatrefoil_jacquard_fabric): colormass, Rico Cilliers
- [Square Tiled Wall](https://polyhaven.com/a/square_tiled_wall): Charlotte Baglioni
- [Terracotta Floor Tiles](https://polyhaven.com/a/terracotta_floor_tiles): Dimitrios Savva
- [Velour Velvet](https://polyhaven.com/a/velour_velvet): colormass, Rico Cilliers
- [White Planks Clean](https://polyhaven.com/a/white_planks_clean): Rob Tuytel
- [Wood Floor Worn](https://polyhaven.com/a/wood_floor_worn): Dimitrios Savva
- [Wool Boucle](https://polyhaven.com/a/wool_boucle): colormass, Rico Cilliers

## Not verified

- **The voice "Rupert".** The local copy of ZONOS3-Mini ships it under the project's MIT licence, but neither its
  `NOTICE` nor the voices' `README.md` says who was recorded or on what terms. Ask Zyphra before a commercial release.
- **The ZONOS3-Mini weights.** The project's `README.md` says MIT for "ZONOS3", the weights page says Apache-2.0.
  Both allow this use; which one governs was not settled.
- **Each Poly Haven asset on its own page.** The site states one licence for everything; the pages were not opened one by one.
