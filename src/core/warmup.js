function runStartupWarmup(done) {
    const steps = [
        {
            label: '武器モデルを準備中',
            run: () => {
                [heldGunModel, heldRifleModel, heldShotgunModel, heldFlareGunModel].forEach((m) => {
                    m.traverse((o) => {
                        if (o.isMesh) {
                            o.geometry.computeBoundingSphere();
                        }
                    });
                });
            },
        },
        {
            label: 'ライティングを調整中',
            run: () => {
                const originalIntensity = sun.intensity;
                sun.intensity = originalIntensity * 2.2;
                renderer.render(scene, camera);
                requestAnimationFrame(() => {
                    sun.intensity = originalIntensity;
                    renderer.render(scene, camera);
                });
            },
        },
        {
            label: 'ロビーを構築中',
            run: () => {
                renderer.render(scene, camera);
            },
        },
        { label: '読み込み中', run: () => {} },
    ];
    let i = 0;
    function nextStep() {
        if (i >= steps.length) {
            setLoadingProgress(70, '読み込み中');
            setTimeout(done, 250);
            return;
        }
        const step = steps[i];
        setLoadingProgress((i / steps.length) * 70, step.label);
        try {
            step.run();
        } catch (e) {
            console.error('[起動] ' + step.label + 'で例外', e);
        }
        i++;
        setTimeout(nextStep, 350);
    }
    nextStep();
}
