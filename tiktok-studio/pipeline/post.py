"""Кинопостобработка: python3 post.py <имя> — печатает цепочку фильтров ffmpeg."""
import sys
FILTERS = {
    # свечение ярких мест + холодные тени/тёплый свет + лёгкая хроматическая аберрация + виньетка + зерно
    "camp": ("format=gbrp,split=2[base][hi];[hi]curves=all='0/0 0.62/0 1/1',gblur=sigma=18[bl];"
             "[base][bl]blend=all_mode=screen:all_opacity=0.4,"
             "colorbalance=rs=-0.02:bs=0.05:rh=0.04:bh=-0.02,eq=contrast=1.05:saturation=1.06,"
             "rgbashift=rh=-2:bh=2,vignette=angle=0.5,noise=alls=5:allf=t,format=yuv420p"),
    # «сочная»: то же свечение, контрастнее и насыщеннее, без второй виньетки и с лёгким зерном
    "juicy": ("format=gbrp,split=2[base][hi];[hi]curves=all='0/0 0.6/0 1/1',gblur=sigma=20[bl];"
              "[base][bl]blend=all_mode=screen:all_opacity=0.45,"
              "colorbalance=rs=-0.04:gs=-0.01:bs=0.07:rh=0.05:gh=0.01:bh=-0.04,eq=contrast=1.08:saturation=1.12,"
              "noise=alls=2:allf=t,format=yuv420p"),
}
print(FILTERS[sys.argv[1]])
