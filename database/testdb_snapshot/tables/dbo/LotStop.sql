SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[LotStop] (
    [StopID] int IDENTITY(1000, 1) NOT NULL,
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [Alarm] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopTime] datetime NOT NULL,
    [StopReason] varchar(4000) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopWorker] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [LotStatus] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [ReleaseTime] datetime NOT NULL,
    [ReleaseReason] varchar(4000) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [ReleaseWorker] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_StopList] PRIMARY KEY CLUSTERED ([StopID] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_LotStop_Lot_Seq_Status] ON [dbo].[LotStop] ([Lot] ASC, [Seq] ASC, [Status] ASC) INCLUDE ([StopID]) WITH (FILLFACTOR = 70);
GO
